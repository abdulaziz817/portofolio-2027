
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
      !contentType.startsWith("multipart/form-data;")
    ) {
      throw new ApiError(
        "Format upload audio tidak valid.",
        400
      );
    }

    /* =========================================
       2. READ AUDIO REQUEST
    ========================================= */

    const raw = await readLimited(
      request,
      LIMITS.audio + 65536
    );

    const form = await new Response(
      Buffer.from(raw),
      {
        headers: {
          "Content-Type": contentType,
        },
      }
    )
      .formData()
      .catch(() => {
        throw new ApiError(
          "Audio tidak dapat dibaca.",
          400
        );
      });

    const file = form.get("file");

    /* =========================================
       3. VALIDATE AUDIO FILE
    ========================================= */

    if (
      !(file instanceof File) ||
      !file.size ||
      file.size > LIMITS.audio
    ) {
      throw new ApiError(
        "Audio maksimal 4 MB.",
        413
      );
    }

    /* =========================================
       4. VALIDATE AUDIO FORMAT
    ========================================= */

    if (
      !/\.(webm|wav|mp3|m4a|mp4|ogg|flac|mpeg|mpga)$/i.test(
        file.name
      )
    ) {
      throw new ApiError(
        "Format audio tidak didukung.",
        400
      );
    }

    /* =========================================
       5. APPLY RATE LIMIT
    ========================================= */

    limitRequest(request, "audio");

    /* =========================================
       6. GROQ CONFIGURATION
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
      "whisper-large-v3-turbo";

    /* =========================================
       7. PREPARE GROQ AUDIO REQUEST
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
       8. SEND AUDIO TO GROQ WHISPER
    ========================================= */

    const response = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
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

    /* =========================================
       9. HANDLE GROQ API ERROR
    ========================================= */

    if (!response.ok) {
      throw groqError(response.status);
    }

    /* =========================================
       10. PROCESS TRANSCRIPTION RESULT
    ========================================= */

    const result = await response.json();

    if (
      typeof result.text !== "string" ||
      !result.text.trim()
    ) {
      throw new ApiError(
        "Tidak ada ucapan yang terdeteksi.",
        422
      );
    }

    /* =========================================
       11. RETURN TRANSCRIPTION RESULT
    ========================================= */

    return NextResponse.json({
      text: result.text.trim(),
    });

  } catch (error) {

    /* =========================================
       12. ERROR HANDLING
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
