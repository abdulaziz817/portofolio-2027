import { isIP } from "node:net";

import { LIMITS } from "./nexa-types";

/* ==================================================
   NEXA AI - SERVER UTILITIES
================================================== */

/* ==================================================
   CONFIGURATION
================================================== */

const MAX_RATE_LIMIT_BUCKETS = 10_000;
const MAX_RATE_LIMIT_KEY_LENGTH = 160;

/* ==================================================
   CUSTOM API ERROR
================================================== */

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 500
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* ==================================================
   READ REQUEST WITH SIZE LIMIT
================================================== */

export async function readLimited(
  request: Request,
  max: number
): Promise<Uint8Array> {
  if (!Number.isSafeInteger(max) || max <= 0) {
    throw new ApiError("Batas ukuran request tidak valid.", 500);
  }

  const contentLengthHeader = request.headers.get("content-length");

  if (contentLengthHeader !== null) {
    if (!/^\d+$/.test(contentLengthHeader.trim())) {
      throw new ApiError("Header ukuran data tidak valid.", 400);
    }

    const contentLength = Number(contentLengthHeader);

    if (!Number.isSafeInteger(contentLength)) {
      throw new ApiError("Ukuran data tidak valid.", 400);
    }

    if (contentLength > max) {
      throw new ApiError("Ukuran data terlalu besar.", 413);
    }
  }

  if (!request.body) {
    throw new ApiError("Permintaan kosong.", 400);
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;
      if (!value) continue;

      total += value.byteLength;

      if (total > max) {
        await reader.cancel().catch(() => undefined);
        throw new ApiError("Ukuran data terlalu besar.", 413);
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, total);
}

/* ==================================================
   VALIDATE BASE64 IMAGE
================================================== */

export function validateImage(image: unknown): string {
  if (typeof image !== "string") {
    throw new ApiError("Format gambar tidak valid.", 400);
  }

  const maxBase64Length = Math.ceil(LIMITS.image / 3) * 4;

  if (image.length > maxBase64Length + 64) {
    throw new ApiError("Gambar maksimal 2 MB.", 413);
  }

  const match =
    /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);

  if (!match) {
    throw new ApiError("Gunakan gambar JPG, PNG atau WEBP.", 400);
  }

  const mimeType = match[1];
  const base64 = match[2];
  const bytes = Buffer.from(base64, "base64");

  if (!bytes.length || bytes.length > LIMITS.image) {
    throw new ApiError("Ukuran gambar tidak valid.", 413);
  }

  if (bytes.toString("base64") !== base64) {
    throw new ApiError("Base64 gambar tidak valid.", 400);
  }

  const isJpeg =
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const isPng =
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );

  const isWebp =
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP";

  const valid =
    (mimeType === "jpeg" && isJpeg) ||
    (mimeType === "png" && isPng) ||
    (mimeType === "webp" && isWebp);

  if (!valid) {
    throw new ApiError("Isi file tidak sesuai format gambar.", 400);
  }

  return image;
}

/* ==================================================
   RATE LIMIT DATA STRUCTURE
================================================== */

type Bucket = {
  day: string;
  count: number;
  minute: number;
  calls: number;
};

const globalState = globalThis as typeof globalThis & {
  __nexaBuckets?: Map<string, Bucket>;
};

const buckets = (globalState.__nexaBuckets ??= new Map<string, Bucket>());

/* ==================================================
   ENVIRONMENT NUMBER
================================================== */

function positiveEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw?.trim()) return fallback;

  const value = Number(raw);

  return Number.isSafeInteger(value) && value > 0
    ? value
    : fallback;
}

/* ==================================================
   RATE LIMIT BUCKET HELPERS
================================================== */

function getNextBucket(
  key: string,
  daily: number,
  rpm: number,
  now: number
): Bucket {
  const day = new Date(now).toISOString().slice(0, 10);
  const minute = Math.floor(now / 60_000);
  const current = buckets.get(key);

  const bucket: Bucket =
    !current || current.day !== day
      ? { day, count: 0, minute, calls: 0 }
      : { ...current };

  if (bucket.minute !== minute) {
    bucket.minute = minute;
    bucket.calls = 0;
  }

  if (bucket.count >= daily || bucket.calls >= rpm) {
    throw new ApiError(
      "Batas pemakaian Nexa tercapai. Coba lagi nanti.",
      429
    );
  }

  bucket.count += 1;
  bucket.calls += 1;

  return bucket;
}

function pruneBuckets(day: string): void {
  for (const [key, bucket] of buckets) {
    if (bucket.day !== day) buckets.delete(key);
  }

  while (buckets.size > MAX_RATE_LIMIT_BUCKETS - 2) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

function getVisitorKey(request: Request): string {
  const configuredHeader = process.env.NEXA_TRUSTED_IP_HEADER?.trim();

  if (!configuredHeader) {
    return "shared";
  }

  // Only configure this header when the hosting reverse proxy overwrites it.
  // Never trust a client-controlled forwarding header directly.
  const raw = request.headers.get(configuredHeader);
  const candidate = raw?.split(",")[0]?.trim() ?? "";

  if (!candidate || candidate.length > 96) {
    return "shared";
  }

  // Keep arbitrary header values from creating unbounded or malformed keys.
  const normalized = candidate.replace(/^\[|\]$/g, "");

  if (isIP(normalized) === 0) {
    return "shared";
  }

  return normalized.slice(0, 96);
}

/* ==================================================
   APPLY REQUEST RATE LIMIT
================================================== */

export function limitRequest(
  request: Request,
  kind: "chat" | "vision" | "audio"
): void {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);

  pruneBuckets(day);

  const visitor = getVisitorKey(request);
  const prefix = `NEXA_${kind.toUpperCase()}`;

  const globalDaily = positiveEnv(
    `${prefix}_DAILY`,
    kind === "vision" ? 40 : kind === "audio" ? 30 : 70
  );

  const userDaily = positiveEnv(
    `${prefix}_PER_USER`,
    kind === "vision" ? 5 : kind === "audio" ? 5 : 15
  );

  const globalKey = `global:${kind}`;
  const userKey = `visitor:${kind}:${visitor}`;

  if (
    globalKey.length > MAX_RATE_LIMIT_KEY_LENGTH ||
    userKey.length > MAX_RATE_LIMIT_KEY_LENGTH
  ) {
    throw new ApiError("Konfigurasi rate limit tidak valid.", 500);
  }

  // Compute both buckets before writing either one, so a rejected visitor
  // request does not consume a global request slot.
  const globalNext = getNextBucket(globalKey, globalDaily, 8, now);
  const userNext = getNextBucket(userKey, userDaily, 4, now);

  buckets.set(globalKey, globalNext);
  buckets.set(userKey, userNext);
}

/* ==================================================
   UNIVERSAL ERROR HANDLER
================================================== */

export function errorMessage(error: unknown): {
  error: string;
  status: number;
} {
  if (error instanceof ApiError) {
    return {
      error: error.message,
      status: error.status,
    };
  }

  if (
    error instanceof Error &&
    ["TimeoutError", "AbortError"].includes(error.name)
  ) {
    return {
      error: "Waktu pemrosesan AI habis atau dibatalkan.",
      status: 504,
    };
  }

  console.error(
    "Nexa error:",
    error instanceof Error ? error.name : "unknown"
  );

  return {
    error: "Layanan Nexa sedang mengalami kendala. Coba lagi nanti.",
    status: 500,
  };
}

/* ==================================================
   GROQ API ERROR HANDLER
================================================== */

export function groqError(status: number): ApiError {
  if (status === 429) {
    return new ApiError(
      "Kuota Groq mencapai batas. Coba lagi nanti.",
      429
    );
  }

  if ([401, 403, 404].includes(status)) {
    return new ApiError(
      "Model atau akses Groq belum tersedia. Periksa konfigurasi server.",
      503
    );
  }

  if (status === 413) {
    return new ApiError("Data terlalu besar untuk AI.", 413);
  }

  return new ApiError(
    "Groq gagal memproses permintaan. Periksa model, format input dan konfigurasi.",
    502
  );
}

/* ==================================================
   SAFE URL VALIDATION
================================================== */

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return false;
  }

  const [a, b] = parts;

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

function isPrivateIpv6(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  return (
    host === "::" ||
    host === "::1" ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    /^fe[89ab]/.test(host) ||
    host.startsWith("::ffff:127.") ||
    host.startsWith("::ffff:10.") ||
    host.startsWith("::ffff:192.168.")
  );
}

export function safeUrl(url: unknown): url is string {
  if (typeof url !== "string" || url.length > 2048) {
    return false;
  }

  try {
    const parsed = new URL(url);

    if (
      !["https:", "http:"].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password
    ) {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname === "metadata.google.internal"
    ) {
      return false;
    }

    const ipVersion = isIP(hostname.replace(/^\[|\]$/g, ""));

    if (ipVersion === 4 && isPrivateIpv4(hostname)) {
      return false;
    }

    if (ipVersion === 6 && isPrivateIpv6(hostname)) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}
