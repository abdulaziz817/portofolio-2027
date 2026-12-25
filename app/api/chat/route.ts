
import { NextResponse } from "next/server";

import {
  searchPortfolio,
} from "@/app/lib/ai/search";

import {
  createSystemPrompt,
  type AssistantMode,
} from "@/app/lib/ai/prompt";

import {
  LIMITS,
  TOOLS,
  type ChatEvent,
  type Mode,
  type Source,
  type Tool,
  type Search,
} from "@/app/lib/ai/nexa-types";

import {
  ApiError,
  readLimited,
  validateImage,
  safeUrl,
  limitRequest,
  groqError,
  errorMessage,
} from "@/app/lib/ai/nexa-server";

/* ==================================================
   CONFIGURATION
================================================== */

export const runtime = "nodejs";

export const maxDuration = 60;

/* ==================================================
   TYPES
================================================== */

type History = {
  role: "assistant" | "user";
  content: string;
};

type Part =
  | {
      type: "text";
      text: string;
    }
  | {
      type: "image_url";
      image_url: {
        url: string;
      };
    };

type GroqMessage = {
  role: "system" | "user" | "assistant";

  content: string | Part[];
};

type Result = {
  answer: string;

  sources: Source[];

  mode: Mode;
};

const enc = new TextEncoder();

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

/* ==================================================
   VALIDATE CHAT MEMORY
================================================== */

function parseHistory(
  value: unknown
): History[] {

  if (!Array.isArray(value)) {
    return [];
  }

  let remaining = LIMITS.historyChars;

  const history: History[] = [];

  for (const m of value
    .slice(-LIMITS.historyMessages)
    .reverse()) {

    if (
      !isRecord(m) ||
      (m.role !== "user" && m.role !== "assistant") ||
      typeof m.content !== "string" ||
      remaining <= 0
    ) {
      continue;
    }

    const content = m.content.slice(
      0,
      Math.min(1400, remaining)
    );

    remaining -= content.length;

    history.unshift({
      role: m.role,

      content,
    });

  }

  return history;
}

/* ==================================================
   GREETING DETECTION
================================================== */

function isGreeting(text: string): boolean {

  return /^(halo|hai|hi|hello|hey|pagi|selamat pagi|selamat siang|selamat sore|selamat malam|assalamualaikum|apa kabar|tes|test)(\s+(nexa|tanya si aziz|aziz))?[!?. ]*$/i.test(
    text
  );

}

/* ==================================================
   PORTFOLIO QUESTION DETECTION
================================================== */

function isPortfolioQuestion(
  text: string,

  history: History[]
): boolean {

  if (
    /\b(abdul aziz|aziz|pemilik website)\b/i.test(
      text
    )
  ) {
    return true;
  }

  const topic =
    /\b(portofolio|portfolio|pendidikan|pengalaman|keahlian|skills?|proyek|projects?|sertifikat|kontak|organisasi)\b/i;

  if (
    topic.test(text) &&
    /\b(dia|beliau|pemilik)\b/i.test(text)
  ) {
    return true;
  }

  if (
    /^(apa|apa saja|sebutkan|lihat|tampilkan|ceritakan)\s+(keahlian|skill|proyek|project|pengalaman|pendidikan|portofolio)(nya)?[?.!]*$/i.test(
      text
    )
  ) {
    return true;
  }

  return (
    text.length < 110 &&
    /\b(dia|beliau|nya|aziz)\b/i.test(text) &&
    topic.test(text) &&
    history.some(
      (m) =>
        m.role === "user" &&
        /\baziz\b/i.test(m.content)
    )
  );

}

/* ==================================================
   AUTOMATIC WEB SEARCH DETECTION
================================================== */

function autoSearch(text: string): boolean {

  return /\b(terbaru|terkini|hari ini|sekarang|berita|harga|rilis|tahun ini|cari|carikan|referensi|sumber|jurnal|browsing|search|cuaca|siapa presiden)\b/i.test(
    text
  );

}


/* ==================================================
   AUTOMATIC CHART INTENT DETECTION
================================================== */

function isChartRequest(
  text: string,
  history: History[]
): boolean {
  const chartPattern =
    /\b(grafik(?:nya)?|graph|chart(?:nya)?|cart(?:nya)?|diagram|plot|visualisasi data|candlestick|candle[ -]?stick|candle)\b/i;

  if (chartPattern.test(text)) {
    return true;
  }

  const shortFollowUp =
    /\b(buatkan|buat|bikin|tampilkan|coba|lanjutkan|ubah|jadikan)\b/i.test(text) &&
    /\b(itu|nya|dong|aja|tersebut|chart|grafik|cart)\b/i.test(text);

  return (
    text.length <= 180 &&
    shortFollowUp &&
    history.some(
      (item) =>
        item.role === "user" &&
        chartPattern.test(item.content)
    )
  );
}

/* ==================================================
   VALIDATE AND REMOVE DUPLICATE SOURCES
================================================== */

function collectSources(
  items: {
    title?: unknown;

    url?: unknown;
  }[]
): Source[] {

  const out: Source[] = [];

  for (const item of items) {

    if (out.length >= 10) {
      break;
    }

    const title =
      typeof item?.title === "string"
        ? item.title.trim().slice(0, 300)
        : "";

    if (
      title &&
      typeof item.url === "string" &&
      item.url.length <= 2048 &&
      safeUrl(item.url) &&
      !out.some((source) => source.url === item.url)
    ) {

      out.push({
        title,
        url: item.url,
      });

    }

  }

  return out;
}

/* ==================================================
   TAVILY WEB SEARCH
================================================== */

async function searchWeb(
  query: string,

  signal: AbortSignal
): Promise<{
  sources: Source[];

  context: string;
}> {

  const key = process.env.TAVILY_API_KEY;

  if (!key) {

    throw new ApiError(
      "Tavily belum dikonfigurasi. Matikan Web Search atau hubungi admin.",
      503
    );

  }

  const response = await fetch(
    "https://api.tavily.com/search",

    {
      method: "POST",

      headers: {
        Authorization: "Bearer " + key,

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

      signal: AbortSignal.any([
        signal,

        AbortSignal.timeout(15000),
      ]),

      cache: "no-store",
    }
  );

  if (!response.ok) {

    throw new ApiError(

      response.status === 429
        ? "Kuota Tavily mencapai batas."
        : "Pencarian internet gagal. Coba matikan Web Search.",

      response.status === 429
        ? 429
        : 502

    );

  }

  const payload: unknown = await response
    .json()
    .catch(() => null);

  const rawResults =
    isRecord(payload) && Array.isArray(payload.results)
      ? payload.results
      : [];

  const valid = rawResults.filter(
    (item): item is Record<string, unknown> =>
      isRecord(item) &&
      typeof item.title === "string" &&
      typeof item.url === "string" &&
      item.url.length <= 2048 &&
      safeUrl(item.url) &&
      typeof item.content === "string"
  );

  return {

    sources: collectSources(valid),

    context: valid
      .map(
        (x) => `
Judul: ${x.title}
URL: ${x.url}
Informasi: ${String(x.content).slice(0, 1600)}
`
      )
      .join("\n\n"),

  };

}

/* ==================================================
   NORMAL OR COMPLETED RESPONSE
================================================== */

function completed(
  result: Result,

  stream: boolean
) {

  if (!stream) {

    return NextResponse.json(result);

  }

  const events: ChatEvent[] = [

    {
      type: "meta",

      mode: result.mode,

      sources: result.sources,
    },

    {
      type: "delta",

      text: result.answer,
    },

    {
      type: "done",
    },

  ];

  return new Response(

    events
      .map(
        (e) => JSON.stringify(e) + "\n"
      )
      .join(""),

    {

      headers: {

        "Content-Type":
          "application/x-ndjson; charset=utf-8",

        "Cache-Control": "no-store",

      },

    }

  );

}

/* ==================================================
   REAL-TIME STREAMING RESPONSE
================================================== */

function streamCompletion(

  upstream: ReadableStream<Uint8Array>,

  mode: Mode,

  sources: Source[],

  abort: AbortController

): Response {

  const reader = upstream.getReader();

  let cancelled = false;

  const body = new ReadableStream<Uint8Array>({

    async start(controller) {

      /* STREAM EVENT */

      const emit = (event: ChatEvent) => {

        if (!cancelled) {

          controller.enqueue(
            enc.encode(
              JSON.stringify(event) + "\n"
            )
          );

        }

      };

      const decoder = new TextDecoder();

      let pending = "";

      let gotContent = false;

      let ended = false;

      let truncated = false;

      /* READ GROQ SSE EVENT */

      const handle = (line: string) => {

        if (!line.startsWith("data:")) {

          return;

        }

        const value = line
          .slice(5)
          .trim();

        if (value === "[DONE]") {

          ended = true;

          return;

        }

        if (!value) return;

        const parsed: unknown = JSON.parse(value);

        if (!isRecord(parsed)) {
          throw new Error("Invalid upstream stream event");
        }

        if (parsed.error) {
          throw new Error("Upstream stream error");
        }

        const choices = Array.isArray(parsed.choices)
          ? parsed.choices
          : [];
        const choice = choices[0];
        const choiceRecord = isRecord(choice) ? choice : null;
        const delta =
          choiceRecord && isRecord(choiceRecord.delta)
            ? choiceRecord.delta
            : null;

        if (choiceRecord?.finish_reason === "length") {
          truncated = true;
        }

        const text = delta?.content;

        // Hanya mengirim jawaban final.
        // Reasoning internal tidak dikirim
        // ke frontend.

        if (
          typeof text === "string" &&
          text
        ) {

          gotContent = true;

          emit({

            type: "delta",

            text,

          });

        }

      };

      try {

        /* SEND RESPONSE METADATA */

        emit({

          type: "meta",

          mode,

          sources,

        });

        /* READ STREAM */

        while (!ended && !cancelled) {

          const {
            done,
            value,
          } = await reader.read();

          if (done) {

            pending += decoder.decode();

            if (pending.trim()) {

              handle(
                pending.trimEnd()
              );

            }

            break;

          }

          pending += decoder.decode(
            value,
            { stream: true }
          );

          if (pending.length > 1_000_000) {
            throw new Error("Upstream stream event is too large");
          }

          const lines = pending.split("\n");

          pending = lines.pop() ?? "";

          for (const line of lines) {

            handle(line.trimEnd());

          }

        }

        /* FINISH STREAM */

        if (!cancelled) {

          if (!gotContent) {

            emit({

              type: "error",

              message:
                "AI tidak menghasilkan jawaban. Coba lagi.",

            });

          } else if (
            !ended ||
            truncated
          ) {

            emit({

              type: "error",

              message:
                "Jawaban terpotong atau koneksi berakhir. Coba lagi atau minta jawaban lebih pendek.",

            });

          } else {

            emit({

              type: "done",

            });

          }

        }

      } catch {

        emit({

          type: "error",

          message:
            "Aliran jawaban terputus. Silakan coba lagi.",

        });

      } finally {

        await reader
          .cancel()
          .catch(() => {});

        if (!cancelled) {

          controller.close();

        }

      }

    },

    /* STOP GENERATING */

    cancel() {

      cancelled = true;

      abort.abort();

      return reader
        .cancel()
        .catch(() => {});

    },

  });

  return new Response(body, {

    headers: {

      "Content-Type":
        "application/x-ndjson; charset=utf-8",

      "Cache-Control":
        "no-cache, no-transform",

      "X-Accel-Buffering": "no",

    },

  });

}

/* ==================================================
   MAIN CHAT API
================================================== */

export async function POST(
  request: Request
) {

  try {

    /* =========================================
       1. READ REQUEST BODY
    ========================================= */

    const raw = await readLimited(

      request,

      3 * 1024 * 1024

    );

    let data: Record<string, unknown>;

    try {

      const body: unknown = JSON.parse(
        Buffer.from(raw).toString("utf8")
      );

      if (!isRecord(body)) {
        throw new Error();
      }

      data = body;

    } catch {

      throw new ApiError(
        "Format permintaan tidak valid.",
        400
      );

    }

    /* =========================================
       2. VALIDATE IMAGE
    ========================================= */

    const image =
      data.image == null
        ? null
        : validateImage(data.image);

    /* =========================================
       3. VALIDATE DOCUMENT
    ========================================= */

    let doc: {

      name: string;

      text: string;

    } | null = null;

    if (data.document != null) {

      const d = data.document;

      if (
        !isRecord(d) ||
        typeof d.name !== "string" ||
        typeof d.text !== "string" ||
        !d.text.trim() ||
        d.text.length > LIMITS.documentChars ||
        d.name.trim().length === 0
      ) {

        throw new ApiError(
          "Teks dokumen tidak valid atau terlalu panjang.",
          400
        );

      }

      doc = {
        name: d.name
          .replace(/[\u0000-\u001F\u007F]/g, " ")
          .trim()
          .slice(0, 150),
        text: d.text,
      };

    }

    if (image && doc) {

      throw new ApiError(
        "Kirim satu gambar atau dokumen per pesan.",
        400
      );

    }

    /* =========================================
       4. VALIDATE MESSAGE
    ========================================= */

    const message =
      typeof data.message === "string"
        ? data.message.trim()
        : "";

    if (

      message.length > LIMITS.message ||

      (!message && !image && !doc)

    ) {

      throw new ApiError(
        "Masukkan pertanyaan atau lampiran (maks. 2000 karakter).",
        400
      );

    }

    const question =
      message ||

      (
        image
          ? "Jelaskan isi gambar ini."
          : "Rangkum dokumen ini."
      );

    /* =========================================
       5. CHAT MEMORY AND OPTIONS
    ========================================= */

    const history =
      parseHistory(data.history);

    const requestedTool: Tool =
      TOOLS.some((t) => t.id === data.tool)
        ? (data.tool as Tool)
        : "chat";

    // Permintaan grafik eksplisit tidak boleh jatuh ke
    // instruksi chat biasa hanya karena UI mengirim tool="chat".
    const tool: Tool =
      requestedTool === "chat" &&
      !image &&
      !doc &&
      isChartRequest(question, history)
        ? "chart"
        : requestedTool;

    const search: Search =
      ["auto", "on", "off"].includes(
        String(data.search)
      )
        ? (data.search as Search)
        : "auto";

    const deep =
      data.deep === true;

    const stream =
      data.stream === true;

    /* =========================================
       6. CODE INTERPRETER VALIDATION
    ========================================= */

    if (

      tool === "python" &&

      process.env
        .NEXA_ENABLE_CODE_INTERPRETER !== "true"

    ) {

      throw new ApiError(
        "Code Interpreter dinonaktifkan admin. Aktifkan hanya jika biaya Groq tool sudah dipahami.",
        403
      );

    }

    if (
      image &&
      tool === "python"
    ) {

      throw new ApiError(
        "Lepaskan konteks gambar sebelum menjalankan Python.",
        400
      );

    }

    /* =========================================
       7. APPLY RATE LIMIT
    ========================================= */

    limitRequest(
      request,
      image ? "vision" : "chat"
    );

    /* =========================================
       8. GREETING MODE
    ========================================= */

    if (

      !image &&

      !doc &&

      tool === "chat" &&

      isGreeting(question)

    ) {

      return completed(

        {

          answer:
            "Halo! 👋 Gue **Tanya Si Aziz**. Lu bisa tanya tentang Aziz, ngobrol, upload gambar atau dokumen, dan mencoba berbagai tools Nexa.",

          sources: [],

          mode: "greeting",

        },

        stream

      );

    }

    /* =========================================
       9. GROQ API CONFIGURATION
    ========================================= */

    const key =
      process.env.GROQ_API_KEY;

    if (!key) {

      throw new ApiError(
        "GROQ_API_KEY belum diatur di server.",
        503
      );

    }

    const abort =
      new AbortController();

    const signal = AbortSignal.any([

      request.signal,

      abort.signal,

      AbortSignal.timeout(55000),

    ]);

    /* =========================================
       10. SELECT ASSISTANT MODE
    ========================================= */

    let mode: AssistantMode =
      "general";

    let sources: Source[] = [];

    let context = "";

    /* VISION MODE */

    if (image) {

      mode = "vision";

    }

    /* DOCUMENT MODE */

    else if (doc) {

      mode = "document";

      context =
        `Dokumen: ${doc.name}\n${doc.text}`;

    }

    /* PORTFOLIO MODE */

    else if (

      tool === "action" ||

      isPortfolioQuestion(
        question,

        history
      )

    ) {

      mode = "portfolio";

      const items =
        await searchPortfolio(
          question,
          5
        );

      sources =
        collectSources(items || []);

      context = (items || [])
        .map(
          (item) => `
Judul: ${item.title}
URL: ${item.url}
Informasi: ${String(item.content ?? "").slice(0, 2000)}
`
        )
        .join("\n\n");

    }

    /* WEB SEARCH MODE */

    else if (

      search === "on" ||

      (
        search === "auto" &&

        autoSearch(question)
      )

    ) {

      const result =
        await searchWeb(
          question,

          signal
        );

      sources =
        result.sources;

      context =
        result.context;

    }

    /* =========================================
       11. AUTOMATIC AI MODEL SELECTION
    ========================================= */

    const model = image

      ? (
          process.env.GROQ_VISION_MODEL ||
          "qwen/qwen3.8-27b"
        )

      : (
          process.env.GROQ_MODEL ||
          "openai/gpt-oss-120b"
        );

    /* =========================================
       12. BUILD AI MESSAGES
    ========================================= */

    const messages: GroqMessage[] = [

      {

        role: "system",

        content: createSystemPrompt(

          context,

          mode,

          tool

        ),

      },

      ...history,

      {

        role: "user",

        content: image

          ? [

              {

                type: "text",

                text: question,

              },

              {

                type: "image_url",

                image_url: {

                  url: image,

                },

              },

            ]

          : question,

      },

    ];

    /* =========================================
       13. STREAMING CONFIGURATION
    ========================================= */

    // Code Interpreter menggunakan respons
    // non-streaming pada request Groq.

    const streaming =
      stream && tool !== "python";

    /* =========================================
       14. OUTPUT TOKEN CONFIGURATION
    ========================================= */

    const maxTokens =

      tool === "preview" ||
      tool === "file"

        ? 4096

        : deep ||
            tool === "python"

          ? 3072

          : 1800;

    /* =========================================
       15. GROQ REQUEST PAYLOAD
    ========================================= */

    const payload = {

      model,

      messages,

      stream: streaming,

      temperature: image
        ? 0.7
        : 0.4,

      max_completion_tokens:
        maxTokens,

      /* DEEP THINK */

      reasoning_effort: image

        ? (
            deep
              ? "default"
              : "none"
          )

        : (
            deep
              ? "high"
              : "low"
          ),

      /* HIDE INTERNAL REASONING */

      ...(image

        ? (
            deep

              ? {
                  reasoning_format: "hidden",
                }

              : {}
          )

        : {
            include_reasoning: false,
          }
      ),

      /* CODE INTERPRETER */

      ...(tool === "python"

        ? {

            tool_choice: "required",

            tools: [

              {

                type: "code_interpreter",

              },

            ],

          }

        : {}

      ),

    };

    /* =========================================
       16. SEND REQUEST TO GROQ
    ========================================= */

    const response = await fetch(

      "https://api.groq.com/openai/v1/chat/completions",

      {

        method: "POST",

        headers: {

          Authorization:
            "Bearer " + key,

          "Content-Type":
            "application/json",

        },

        body: JSON.stringify(payload),

        cache: "no-store",

        signal,

      }

    );

    /* =========================================
       17. HANDLE GROQ ERRORS
    ========================================= */

    if (!response.ok) {

      const info: unknown = await response
        .json()
        .catch(() => null);

      const errorInfo =
        isRecord(info) && isRecord(info.error)
          ? info.error
          : null;

      console.error(
        "Groq status:",
        response.status,
        model,
        errorInfo?.code
      );

      throw groqError(
        response.status
      );

    }

    /* =========================================
       18. REAL-TIME STREAMING
    ========================================= */

    if (streaming) {

      if (!response.body) {

        throw new ApiError(
          "Aliran AI tidak tersedia.",
          502
        );

      }

      return streamCompletion(

        response.body,

        mode,

        sources,

        abort

      );

    }

    /* =========================================
       19. NORMAL RESPONSE
    ========================================= */

    const completion: unknown = await response
      .json()
      .catch(() => null);

    const choices =
      isRecord(completion) && Array.isArray(completion.choices)
        ? completion.choices
        : [];
    const firstChoice = isRecord(choices[0])
      ? choices[0]
      : null;
    const assistantMessage =
      firstChoice && isRecord(firstChoice.message)
        ? firstChoice.message
        : null;
    const answer =
      typeof assistantMessage?.content === "string"
        ? assistantMessage.content.trim()
        : "";

    if (

      typeof answer !== "string" ||

      !answer

    ) {

      throw new ApiError(
        "AI belum menghasilkan jawaban.",
        502
      );

    }

    if (

      firstChoice?.finish_reason === "length"

    ) {

      throw new ApiError(
        "Jawaban terlalu panjang. Coba permintaan lebih singkat.",
        502
      );

    }

    return completed(

      {

        answer,

        sources,

        mode,

      },

      stream

    );

  } catch (error) {

    /* =========================================
       20. UNIVERSAL ERROR HANDLING
    ========================================= */

    const {

      error: message,

      status,

    } = errorMessage(error);

    return NextResponse.json(

      {

        error: message,

      },

      {

        status,

      }

    );

  }

}
