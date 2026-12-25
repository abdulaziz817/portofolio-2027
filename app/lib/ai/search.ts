
import fs from "node:fs/promises";
import path from "node:path";

/* ==================================================
   TYPES
================================================== */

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

type ScoredChunk = {
  chunk: PortfolioChunk;
  score: number;
};

/* ==================================================
   CONFIGURATION
================================================== */

const INDEX_PATH = path.join(
  process.cwd(),
  "app",
  "data",
  "portfolio-index.json"
);

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20;
const MAX_QUERY_LENGTH = 500;

const MAX_CHUNK_CONTENT_LENGTH = 100_000;
const MAX_CHUNK_TITLE_LENGTH = 500;

/* ==================================================
   SYNONYMS
================================================== */

const synonyms: Record<string, string[]> = {
  pengalaman: [
    "kerja",
    "pekerjaan",
    "karier",
    "intern",
    "magang",
  ],

  pendidikan: [
    "sekolah",
    "lulusan",
    "belajar",
    "smk",
  ],

  keahlian: [
    "skill",
    "kemampuan",
    "teknologi",
    "kompetensi",
  ],

  proyek: [
    "project",
    "aplikasi",
    "website",
    "portofolio",
  ],

  desain: [
    "grafis",
    "visual",
    "branding",
    "kreatif",
  ],

  fotografi: [
    "foto",
    "fotografer",
    "kamera",
  ],

  website: [
    "web",
    "development",
    "programming",
    "coding",
  ],

  kontak: [
    "hubungi",
    "email",
    "whatsapp",
    "telepon",
  ],
};

/* ==================================================
   VALIDATION HELPERS
================================================== */

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isValidChunk(
  value: unknown
): value is PortfolioChunk {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    typeof value.title === "string" &&
    value.title.trim().length > 0 &&
    value.title.length <= MAX_CHUNK_TITLE_LENGTH &&
    typeof value.url === "string" &&
    value.url.trim().length > 0 &&
    typeof value.content === "string" &&
    value.content.length <= MAX_CHUNK_CONTENT_LENGTH
  );
}

/* ==================================================
   TOKENIZATION
================================================== */

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

function countTokens(
  words: string[]
): Map<string, number> {
  const counts = new Map<string, number>();

  for (const word of words) {
    counts.set(
      word,
      (counts.get(word) ?? 0) + 1
    );
  }

  return counts;
}

/* ==================================================
   QUERY EXPANSION
================================================== */

function expandQuery(query: string): string[] {
  const words = tokenize(query);
  const expanded = new Set(words);

  for (const word of words) {
    for (const [key, values] of Object.entries(synonyms)) {
      if (word === key || values.includes(word)) {
        expanded.add(key);

        for (const value of values) {
          expanded.add(value);
        }
      }
    }
  }

  return [...expanded];
}

/* ==================================================
   QUERY VALIDATION
================================================== */

function validateQuery(query: string): string {
  if (typeof query !== "string") {
    throw new Error(
      "Query pencarian harus berupa teks."
    );
  }

  const normalized = query.trim();

  if (!normalized) {
    throw new Error(
      "Masukkan kata kunci pencarian."
    );
  }

  if (normalized.length > MAX_QUERY_LENGTH) {
    throw new Error(
      "Kata kunci pencarian terlalu panjang."
    );
  }

  return normalized;
}

function normalizeLimit(limit: number): number {
  if (
    !Number.isFinite(limit) ||
    !Number.isInteger(limit)
  ) {
    return DEFAULT_LIMIT;
  }

  return Math.min(
    MAX_LIMIT,
    Math.max(1, limit)
  );
}

/* ==================================================
   LOAD PORTFOLIO INDEX
================================================== */

async function loadPortfolioIndex(): Promise<PortfolioChunk[]> {
  let raw: string;

  try {
    raw = await fs.readFile(
      INDEX_PATH,
      "utf8"
    );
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

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(
      "File portfolio-index.json tidak valid. Jalankan ulang indexing."
    );
  }

  if (
    !isRecord(parsed) ||
    !Array.isArray(parsed.chunks)
  ) {
    throw new Error(
      "Struktur portfolio-index.json tidak valid."
    );
  }

  const chunks = parsed.chunks.filter(
    isValidChunk
  );

  if (chunks.length === 0) {
    throw new Error(
      "Indeks belum memiliki informasi yang valid. Jalankan npm run index:portfolio."
    );
  }

  return chunks;
}

/* ==================================================
   SCORING
================================================== */

function calculateScore(
  queryWords: string[],
  titleCounts: Map<string, number>,
  contentCounts: Map<string, number>
): number {
  let score = 0;

  for (const word of queryWords) {
    const titleMatches =
      titleCounts.get(word) ?? 0;

    const contentMatches =
      contentCounts.get(word) ?? 0;

    score +=
      titleMatches * 3 +
      contentMatches;
  }

  return score;
}

/* ==================================================
   PORTFOLIO SEARCH
================================================== */

export async function searchPortfolio(
  query: string,
  limit = DEFAULT_LIMIT
): Promise<PortfolioChunk[]> {
  /* =========================================
     1. VALIDATE INPUT
  ========================================= */

  const normalizedQuery = validateQuery(query);
  const safeLimit = normalizeLimit(limit);

  /* =========================================
     2. EXPAND QUERY
  ========================================= */

  const queryWords = expandQuery(normalizedQuery);

  if (queryWords.length === 0) {
    return [];
  }

  /* =========================================
     3. LOAD INDEX
  ========================================= */

  const chunks = await loadPortfolioIndex();

  /* =========================================
     4. SCORE DOCUMENTS
  ========================================= */

  const scored: ScoredChunk[] = [];

  for (const chunk of chunks) {
    const titleCounts = countTokens(
      tokenize(chunk.title)
    );

    const contentCounts = countTokens(
      tokenize(chunk.content)
    );

    const score = calculateScore(
      queryWords,
      titleCounts,
      contentCounts
    );

    if (score > 0) {
      scored.push({
        chunk,
        score,
      });
    }
  }

  /* =========================================
     5. SORT AND RETURN RESULTS
  ========================================= */

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, safeLimit)
    .map((item) => item.chunk);
}
