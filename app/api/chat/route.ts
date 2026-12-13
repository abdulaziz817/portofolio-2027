
import { NextResponse } from "next/server";
import { searchPortfolio } from "@/app/lib/ai/search";
import { createSystemPrompt } from "@/app/lib/ai/prompt";

export const runtime = "nodejs";

type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
};

type Source = {
  title: string;
  url: string;
};

function isGreeting(message: string): boolean {
  const normalized = message
    .toLowerCase()
    .trim()
    .replace(/[!?.,]+$/g, "");

  return /^(halo|hai|hi|hello|hey|pagi|selamat pagi|selamat siang|selamat sore|selamat malam|assalamualaikum|apa kabar|tes|test)(\s+(nexa|tanya si aziz|aziz))?$/.test(
    normalized
  );
}

function isPortfolioQuestion(message: string): boolean {
  const text = message.toLowerCase();

  const explicitPortfolioTerms = [
    "abdul aziz",
    "tentang aziz",
    "profil aziz",
    "portofolio aziz",
    "portfolio aziz",
    "website aziz",
    "pemilik website",
    "tanya si aziz",
  ];

  if (
    explicitPortfolioTerms.some((term) => text.includes(term))
  ) {
    return true;
  }

  const portfolioTopics = [
    "portofolio",
    "portfolio",
    "pendidikan",
    "riwayat pendidikan",
    "pengalaman kerja",
    "pengalaman organisasi",
    "keahlian",
    "skill",
    "skills",
    "proyek",
    "project",
    "projects",
    "sertifikat",
    "certification",
    "organisasi",
    "kontak aziz",
    "email aziz",
    "siapa pemilik",
    "tentang pemilik",
  ];

  return portfolioTopics.some((term) => text.includes(term));
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function searchWeb(query: string): Promise<{
  context: string;
  sources: Source[];
}> {
  const apiKey = process.env.TAVILY_API_KEY;

  if (!apiKey) {
    throw new Error(
      "TAVILY_API_KEY belum diatur. Tambahkan API key Tavily di file .env.local."
    );
  }

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      topic: "general",
      search_depth: "basic",
      max_results: 5,
      include_answer: false,
      include_raw_content: false,
    }),
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });

  const responseText = await response.text();

  let data: {
    results?: TavilyResult[];
    message?: string;
    detail?: string;
  };

  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error("Tavily memberikan respons yang tidak valid.");
  }

  if (!response.ok) {
    console.error("TAVILY ERROR:", data);

    throw new Error(
      data.message ||
        data.detail ||
        "Gagal melakukan pencarian internet melalui Tavily."
    );
  }

  const results = Array.isArray(data.results)
    ? data.results
    : [];

  const validResults = results.filter(
    (item) =>
      typeof item.title === "string" &&
      typeof item.url === "string" &&
      typeof item.content === "string" &&
      isValidUrl(item.url)
  );

  const sources = validResults.map((item) => ({
    title: item.title!,
    url: item.url!,
  }));

  const context = validResults
    .map(
      (item, index) => `
SUMBER INTERNET ${index + 1}
Judul: ${item.title}
URL: ${item.url}
Informasi: ${item.content}
`
    )
    .join("\n");

  return { context, sources };
}

async function generateAnswer(
  message: string,
  context: string,
  mode: "portfolio" | "general"
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL;

  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY belum diatur di file .env.local."
    );
  }

  if (!model) {
    throw new Error(
      "GROQ_MODEL belum diatur di file .env.local."
    );
  }

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_completion_tokens: 1200,
        messages: [
          {
            role: "system",
            content: createSystemPrompt(context, mode),
          },
          {
            role: "user",
            content: message,
          },
        ],
      }),
      signal: AbortSignal.timeout(45000),
      cache: "no-store",
    }
  );

  const responseText = await response.text();

  let data: {
    choices?: {
      message?: {
        content?: string;
      };
    }[];
    error?: {
      message?: string;
    };
  };

  try {
    data = JSON.parse(responseText);
  } catch {
    console.error("RESPONS GROQ TIDAK VALID:", responseText);

    throw new Error("Groq memberikan respons yang tidak valid.");
  }

  if (!response.ok) {
    console.error("GROQ ERROR:", data.error);

    throw new Error(
      data.error?.message ||
        "Groq gagal memproses pertanyaan."
    );
  }

  const answer = data.choices?.[0]?.message?.content?.trim();

  if (!answer) {
    throw new Error("AI tidak menghasilkan jawaban.");
  }

  return answer;
}

export async function POST(request: Request) {
  try {
    let body: { message?: string };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Format permintaan tidak valid." },
        { status: 400 }
      );
    }

    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    if (!message || message.length > 1000) {
      return NextResponse.json(
        { error: "Pertanyaan kosong atau terlalu panjang." },
        { status: 400 }
      );
    }

    // 1. Sapaan sederhana tidak perlu pencarian.
    if (isGreeting(message)) {
      return NextResponse.json({
        answer:
          "Halo! 👋 Gue **Tanya Si Aziz**, asisten virtual di website ini. Gue bisa membantu lu mengenal Abdul Aziz atau membahas berbagai topik lainnya. Mau tanya apa?",
        sources: [],
        mode: "greeting",
      });
    }

    // 2. Pertanyaan tentang portofolio Aziz.
    if (isPortfolioQuestion(message)) {
      const results = await searchPortfolio(message, 5);

      if (!results || results.length === 0) {
        return NextResponse.json({
          answer:
            "Informasi tersebut belum gue temukan di data portofolio Abdul Aziz. Coba tanyakan tentang profil, pendidikan, pengalaman, keahlian, atau proyeknya.",
          sources: [],
          mode: "portfolio",
        });
      }

      const context = results
        .map(
          (item, index) => `
SUMBER PORTOFOLIO ${index + 1}
Judul: ${item.title}
URL: ${item.url}
Informasi: ${item.content}
`
        )
        .join("\n");

      const answer = await generateAnswer(
        message,
        context,
        "portfolio"
      );

      const sources = results
        .filter(
          (item) =>
            typeof item.url === "string" &&
            isValidUrl(item.url)
        )
        .map((item) => ({
          title: item.title,
          url: item.url,
        }));

      return NextResponse.json({
        answer,
        sources,
        mode: "portfolio",
      });
    }

    // 3. Pertanyaan umum dicari melalui Tavily.
    const webResults = await searchWeb(message);

    if (!webResults.context) {
      return NextResponse.json({
        answer:
          "Gue belum menemukan sumber internet yang cukup relevan untuk menjawab pertanyaan itu. Coba gunakan kata kunci yang lebih spesifik.",
        sources: [],
        mode: "general",
      });
    }

    const answer = await generateAnswer(
      message,
      webResults.context,
      "general"
    );

    return NextResponse.json({
      answer,
      sources: webResults.sources,
      mode: "general",
    });
  } catch (error) {
    console.error("TANYA SI AZIZ ERROR:", error);

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan pada server.";

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
