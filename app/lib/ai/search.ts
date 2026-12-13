
import fs from "node:fs/promises";
import path from "node:path";

export type PortfolioChunk = {
  id: string;
  title: string;
  url: string;
  content: string;
};

type PortfolioIndex = {
  source: string;
  indexedAt: string;
  totalPages: number;
  totalChunks: number;
  chunks: PortfolioChunk[];
};

const INDEX_PATH = path.join(
  process.cwd(),
  "app",
  "data",
  "portfolio-index.json"
);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

const synonyms: Record<string, string[]> = {
  pengalaman: ["kerja", "pekerjaan", "karier", "intern", "magang"],
  pendidikan: ["sekolah", "lulusan", "belajar", "smk"],
  keahlian: ["skill", "kemampuan", "teknologi", "kompetensi"],
  proyek: ["project", "aplikasi", "website", "portofolio"],
  desain: ["grafis", "visual", "branding", "kreatif"],
  fotografi: ["foto", "fotografer", "kamera"],
  website: ["web", "development", "programming", "coding"],
  kontak: ["hubungi", "email", "whatsapp", "telepon"],
};

function expandQuery(query: string): string[] {
  const words = tokenize(query);
  const expanded = new Set(words);

  for (const word of words) {
    for (const [key, values] of Object.entries(synonyms)) {
      if (word === key || values.includes(word)) {
        expanded.add(key);
        values.forEach((value) => expanded.add(value));
      }
    }
  }

  return [...expanded];
}

export async function searchPortfolio(
  query: string,
  limit = 5
): Promise<PortfolioChunk[]> {
  let raw: string;

  try {
    raw = await fs.readFile(INDEX_PATH, "utf8");
  } catch {
    throw new Error(
      "File indeks AZIZ AI belum ditemukan. Jalankan npm run index:portfolio."
    );
  }

  if (!raw.trim()) {
    throw new Error(
      "File portfolio-index.json kosong. Jalankan ulang indexing."
    );
  }

  let index: PortfolioIndex;

  try {
    index = JSON.parse(raw);
  } catch {
    throw new Error(
      "File portfolio-index.json tidak valid. Jalankan ulang indexing."
    );
  }

  if (!Array.isArray(index.chunks) || index.chunks.length === 0) {
    throw new Error(
      "Indeks belum memiliki informasi. Jalankan npm run index:portfolio."
    );
  }

  const queryWords = expandQuery(query);

  const scored = index.chunks.map((chunk) => {
    const titleWords = tokenize(chunk.title);
    const contentWords = tokenize(chunk.content);

    let score = 0;

    for (const word of queryWords) {
      const titleMatches = titleWords.filter(
        (item) => item === word
      ).length;

      const contentMatches = contentWords.filter(
        (item) => item === word
      ).length;

      score += titleMatches * 3 + contentMatches;
    }

    return { chunk, score };
  });

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.chunk);
}
