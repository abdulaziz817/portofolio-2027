
import { LIMITS } from "./nexa-types";

/* ==================================================
   NEXA AI - SERVER UTILITIES
================================================== */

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

  const length = Number(
    request.headers.get("content-length") || 0
  );

  /* CHECK CONTENT LENGTH */

  if (length > max) {
    throw new ApiError(
      "Ukuran data terlalu besar.",
      413
    );
  }

  /* CHECK REQUEST BODY */

  if (!request.body) {
    throw new ApiError(
      "Permintaan kosong.",
      400
    );
  }

  const reader =
    request.body.getReader();

  const chunks: Uint8Array[] = [];

  let total = 0;

  /* READ BODY STREAM */

  try {
    while (true) {

      const {
        done,
        value,
      } = await reader.read();

      if (done) break;

      total += value.byteLength;

      /* PROTECT SERVER FROM LARGE REQUEST */

      if (total > max) {

        await reader
          .cancel()
          .catch(() => {});

        throw new ApiError(
          "Ukuran data terlalu besar.",
          413
        );
      }

      chunks.push(value);
    }

  } finally {

    reader.releaseLock();

  }

  return Buffer.concat(chunks);
}

/* ==================================================
   VALIDATE BASE64 IMAGE
================================================== */

export function validateImage(
  image: unknown
): string {

  /* CHECK IMAGE TYPE */

  if (typeof image !== "string") {
    throw new ApiError(
      "Format gambar tidak valid.",
      400
    );
  }

  /* CHECK BASE64 SIZE */

  const maxBase64Length =
    Math.ceil(LIMITS.image / 3) * 4;

  if (
    image.length >
    maxBase64Length + 128
  ) {
    throw new ApiError(
      "Gambar maksimal 2 MB.",
      413
    );
  }

  /* ALLOWED IMAGE FORMATS */

  const match =
    /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(
      image
    );

  if (!match) {
    throw new ApiError(
      "Gunakan gambar JPG, PNG atau WEBP.",
      400
    );
  }

  const mimeType = match[1];

  const base64 = match[2];

  /* DECODE BASE64 */

  const bytes = Buffer.from(
    base64,
    "base64"
  );

  /* CHECK IMAGE FILE SIZE */

  if (
    !bytes.length ||
    bytes.length > LIMITS.image
  ) {
    throw new ApiError(
      "Ukuran gambar tidak valid.",
      413
    );
  }

  /* CHECK BASE64 VALIDITY */

  if (
    bytes.toString("base64") !== base64
  ) {
    throw new ApiError(
      "Base64 gambar tidak valid.",
      400
    );
  }

  /* =========================================
     VALIDATE IMAGE SIGNATURE
  ========================================= */

  const isJpeg =
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255;

  const isPng = bytes
    .subarray(0, 8)
    .equals(
      Buffer.from([
        137,
        80,
        78,
        71,
        13,
        10,
        26,
        10,
      ])
    );

  const isWebp =
    bytes.toString("ascii", 0, 4) ===
      "RIFF" &&
    bytes.toString("ascii", 8, 12) ===
      "WEBP";

  const valid =
    (mimeType === "jpeg" && isJpeg) ||
    (mimeType === "png" && isPng) ||
    (mimeType === "webp" && isWebp);

  if (!valid) {
    throw new ApiError(
      "Isi file tidak sesuai format gambar.",
      400
    );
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

/* ==================================================
   GLOBAL RATE LIMIT STORAGE
================================================== */

const globalState =
  globalThis as typeof globalThis & {

    __nexaBuckets?: Map<string, Bucket>;

  };

const buckets =
  (globalState.__nexaBuckets ??=
    new Map<string, Bucket>());

/* ==================================================
   READ ENVIRONMENT NUMBER
================================================== */

function positiveEnv(
  name: string,

  fallback: number
): number {

  const value = Number(
    process.env[name]
  );

  return Number.isSafeInteger(value) &&
    value > 0
    ? value
    : fallback;
}

/* ==================================================
   VALIDATE RATE LIMIT BUCKET
================================================== */

function nextBucket(
  key: string,

  daily: number,

  rpm: number
): Bucket {

  const day = new Date()
    .toISOString()
    .slice(0, 10);

  const minute = Math.floor(
    Date.now() / 60000
  );

  let b = buckets.get(key);

  /* RESET DAILY COUNTER */

  b =
    !b || b.day !== day
      ? {
          day,
          count: 0,
          minute,
          calls: 0,
        }
      : { ...b };

  /* RESET MINUTE COUNTER */

  if (b.minute !== minute) {

    b.minute = minute;

    b.calls = 0;

  }

  /* CHECK QUOTA */

  if (
    b.count >= daily ||
    b.calls >= rpm
  ) {
    throw new ApiError(
      "Batas pemakaian Nexa tercapai. Coba lagi nanti.",
      429
    );
  }

  b.count++;

  b.calls++;

  return b;
}

/* ==================================================
   APPLY REQUEST RATE LIMIT
================================================== */

export function limitRequest(
  request: Request,

  kind:
    | "chat"
    | "vision"
    | "audio"
) {

  const day = new Date()
    .toISOString()
    .slice(0, 10);

  /* REMOVE EXPIRED COUNTERS */

  for (const [key, b] of buckets) {

    if (b.day !== day) {
      buckets.delete(key);
    }

  }

  /* =========================================
     IDENTIFY VISITOR
  ========================================= */

  // Header IP hanya boleh dipercaya
  // apabila berasal dari reverse proxy
  // yang benar-benar tepercaya.
  //
  // Jika belum diatur, semua pengguna
  // berbagi satu bucket konservatif.

  const header =
    process.env.NEXA_TRUSTED_IP_HEADER;

  const raw = header
    ? request.headers.get(header)
    : null;

  const ip = (
    raw?.split(",")[0]?.trim() ||
    "shared"
  ).slice(0, 96);

  /* =========================================
     GLOBAL DAILY LIMITS
  ========================================= */

  const globalDaily = positiveEnv(

    "NEXA_" +
      kind.toUpperCase() +
      "_DAILY",

    kind === "vision"
      ? 40
      : kind === "audio"
        ? 30
        : 70
  );

  /* =========================================
     PER VISITOR DAILY LIMITS
  ========================================= */

  const userDaily = positiveEnv(

    "NEXA_" +
      kind.toUpperCase() +
      "_PER_USER",

    kind === "vision"
      ? 5
      : kind === "audio"
        ? 5
        : 15
  );

  /* =========================================
     VALIDATE BOTH LIMITS
  ========================================= */

  const globalKey =
    "global:" + kind;

  const userKey =
    "visitor:" + kind + ":" + ip;

  const globalNext = nextBucket(
    globalKey,
    globalDaily,
    8
  );

  const userNext = nextBucket(
    userKey,
    userDaily,
    4
  );

  /* SAVE UPDATED COUNTERS */

  buckets.set(
    globalKey,
    globalNext
  );

  buckets.set(
    userKey,
    userNext
  );
}

/* ==================================================
   UNIVERSAL ERROR HANDLER
================================================== */

export function errorMessage(
  error: unknown
): {
  error: string;
  status: number;
} {

  /* CUSTOM API ERROR */

  if (error instanceof ApiError) {

    return {
      error: error.message,

      status: error.status,
    };

  }

  /* TIMEOUT OR ABORT */

  if (
    error instanceof Error &&
    [
      "TimeoutError",
      "AbortError",
    ].includes(error.name)
  ) {

    return {

      error:
        "Waktu pemrosesan AI habis atau dibatalkan.",

      status: 504,

    };

  }

  /* INTERNAL SERVER ERROR */

  console.error(
    "Nexa error:",

    error instanceof Error
      ? error.name
      : "unknown"
  );

  return {

    error:
      "Layanan Nexa sedang mengalami kendala. Coba lagi nanti.",

    status: 500,

  };
}

/* ==================================================
   GROQ API ERROR HANDLER
================================================== */

export function groqError(
  status: number
): ApiError {

  /* RATE LIMIT */

  if (status === 429) {
    return new ApiError(
      "Kuota Groq mencapai batas. Coba lagi nanti.",
      429
    );
  }

  /* INVALID API KEY OR MODEL */

  if (
    status === 401 ||
    status === 403 ||
    status === 404
  ) {

    return new ApiError(
      "Model atau akses Groq belum tersedia. Periksa konfigurasi server.",
      503
    );

  }

  /* PAYLOAD TOO LARGE */

  if (status === 413) {

    return new ApiError(
      "Data terlalu besar untuk AI.",
      413
    );

  }

  /* OTHER GROQ ERRORS */

  return new ApiError(
    "Groq gagal memproses permintaan. Periksa model, format input dan konfigurasi.",
    502
  );
}

/* ==================================================
   SAFE URL VALIDATION
================================================== */

export function safeUrl(
  url: unknown
): url is string {

  if (typeof url !== "string") {
    return false;
  }

  try {

    const parsed = new URL(url);

    return [
      "https:",
      "http:",
    ].includes(parsed.protocol);

  } catch {

    return false;

  }
}
