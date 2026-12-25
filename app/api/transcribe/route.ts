
import { NextResponse } from "next/server";

import { LIMITS } from "@/app/lib/ai/nexa-types";

import {
  ApiError,
  errorMessage,
  groqError,
  limitRequest,
  readLimited,
} from "@/app/lib/ai/nexa-server";

/* ==================================================
   CONFIGURATION
================================================== */

export const runtime = "nodejs";
export const maxDuration = 60;

const GROQ_TRANSCRIPTION_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";

const DEFAULT_AUDIO_MODEL =
  "whisper-large-v3-turbo";

const MAX_MULTIPART_OVERHEAD = 65536;

const SUPPORTED_AUDIO_EXTENSIONS =
  /\.(webm|wav|mp3|m4a|mp4|ogg|flac|mpeg|mpga)$/i;

/* ==================================================
   RESPONSE HELPERS
================================================== */

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status }
  );
}

/* ==================================================
   AUDIO VALIDATION
================================================== */

function validateAudioFile(
  value: FormDataEntryValue | null
): File {
  if (!(value instanceof File)) {
    throw new ApiError(
      "File audio tidak ditemukan.",
      400
    );
  }

  if (value.size === 0) {
    throw new ApiError(
      "File audio kosong.",
      400
    );
  }

  if (value.size > LIMITS.audio) {
    throw new ApiError(
      "Audio maksimal 4 MB.",
      413
    );
  }

  if (
    !SUPPORTED_AUDIO_EXTENSIONS.test(value.name)
  ) {
    throw new ApiError(
      "Format audio tidak didukung.",
      400
    );
  }

  return value;
}

/* ==================================================
   AUDIO TRANSCRIPTION API
================================================== */

export async function POST(request: Request) {
  try {
    /* =========================================
       1. VALIDATE REQUEST FORMAT
    ========================================= */

    const contentType =
      request.headers.get("content-type") || "";

    if (
      !/^multipart\/form-data\s*;/i.test(contentType)
    ) {
      throw new ApiError(
        "Format upload audio tidak valid.",
        400
      );
    }

    /* =========================================
       2. APPLY RATE LIMIT EARLY
    ========================================= */

    limitRequest(request, "audio");

    /* =========================================
       3. CHECK GROQ CONFIGURATION
    ========================================= */

    const key = process.env.GROQ_API_KEY;

    if (!key) {
      throw new ApiError(
        "Voice belum dikonfigurasi.",
        503
      );
    }

    const model =
      process.env.GROQ_AUDIO_MODEL ||
      DEFAULT_AUDIO_MODEL;

    /* =========================================
       4. READ LIMITED REQUEST BODY
    ========================================= */

    const raw = await readLimited(
      request,
      LIMITS.audio + MAX_MULTIPART_OVERHEAD
    );

    /* =========================================
       5. PARSE MULTIPART FORM DATA
    ========================================= */

    let form: FormData;

    try {
      form = await new Response(
        Buffer.from(raw),
        {
          headers: {
            "Content-Type": contentType,
          },
        }
      ).formData();
    } catch {
      throw new ApiError(
        "Audio tidak dapat dibaca.",
        400
      );
    }

    /* =========================================
       6. VALIDATE AUDIO FILE
    ========================================= */

    const file = validateAudioFile(
      form.get("file")
    );

    /* =========================================
       7. PREPARE GROQ REQUEST
    ========================================= */

    const payload = new FormData();

    payload.append(
      "file",
      file,
      file.name
    );

    payload.append(
      "model",
      model
    );

    payload.append(
      "response_format",
      "json"
    );

    /* =========================================
       8. SEND AUDIO TO GROQ
    ========================================= */

    let response: Response;

    try {
      response = await fetch(
        GROQ_TRANSCRIPTION_URL,
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${key}`,
          },

          body: payload,

          cache: "no-store",

          signal: AbortSignal.any([
            request.signal,
            AbortSignal.timeout(50000),
          ]),
        }
      );
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        throw error;
      }

      throw new ApiError(
        "Layanan transkripsi sedang tidak dapat dihubungi.",
        502
      );
    }

    /* =========================================
       9. HANDLE GROQ API ERRORS
    ========================================= */

    if (!response.ok) {
      throw groqError(response.status);
    }

    /* =========================================
       10. VALIDATE GROQ RESPONSE
    ========================================= */

    let result: unknown;

    try {
      result = await response.json();
    } catch {
      throw new ApiError(
        "Respons transkripsi tidak valid.",
        502
      );
    }

    if (
      !result ||
      typeof result !== "object" ||
      !("text" in result) ||
      typeof result.text !== "string"
    ) {
      throw new ApiError(
        "Respons transkripsi tidak valid.",
        502
      );
    }

    const transcription = result.text.trim();

    if (!transcription) {
      throw new ApiError(
        "Tidak ada ucapan yang terdeteksi.",
        422
      );
    }

    /* =========================================
       11. RETURN TRANSCRIPTION
    ========================================= */

    return NextResponse.json(
      {
        text: transcription,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    /* =========================================
       12. ERROR HANDLING
    ========================================= */

    const {
      error: message,
      status,
    } = errorMessage(error);

    return jsonError(message, status);
  }
}
