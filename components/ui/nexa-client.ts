
import {
  LIMITS,

  type Attachment,

  type Message,
} from "@/app/lib/ai/nexa-types";

/* ==================================================
   NEXA CLIENT TYPES
================================================== */

export type Thread = {

  id: string;

  title: string;

  updated: number;

  messages: Message[];

  activeAttachment: Attachment | null;

};

export type SavedState = {

  threads: Thread[];

  currentId: string;

  theme:
    | "dark"
    | "light"
    | "auto";

  historyEnabled: boolean;

};

/* ==================================================
   GENERATE UNIQUE ID
================================================== */

export const id = () =>

  crypto.randomUUID?.() ||

  Date.now().toString(36) +
    Math.random().toString(36).slice(2);

/* ==================================================
   CREATE NEW CHAT THREAD
================================================== */

export function newThread(): Thread {

  return {

    id: id(),

    title: "Percakapan baru",

    updated: Date.now(),

    messages: [],

    activeAttachment: null,

  };

}

/* ==================================================
   INDEXEDDB DATABASE
================================================== */

function database(): Promise<IDBDatabase> {

  return new Promise(
    (resolve, reject) => {

      const req = indexedDB.open(

        "nexa-ai-history-v2",

        1

      );

      /* CREATE DATABASE STORE */

      req.onupgradeneeded = () => {

        req.result.createObjectStore(
          "state"
        );

      };

      /* DATABASE SUCCESS */

      req.onsuccess = () => {

        resolve(req.result);

      };

      /* DATABASE ERROR */

      req.onerror = () => {

        reject(req.error);

      };

    }
  );

}

/* ==================================================
   READ SAVED CHAT HISTORY
================================================== */

export async function readState():
  Promise<SavedState | undefined> {

  const db = await database();

  try {

    return await new Promise(

      (resolve, reject) => {

        const req = db

          .transaction(
            "state",
            "readonly"
          )

          .objectStore("state")

          .get("latest");

        req.onsuccess = () => {

          resolve(

            req.result as
              | SavedState
              | undefined

          );

        };

        req.onerror = () => {

          reject(req.error);

        };

      }

    );

  } finally {

    db.close();

  }

}

/* ==================================================
   SAVE OR DELETE CHAT HISTORY
================================================== */

export async function writeState(

  state: SavedState | null

): Promise<void> {

  const db = await database();

  try {

    await new Promise<void>(

      (resolve, reject) => {

        const tx = db.transaction(

          "state",

          "readwrite"

        );

        const store =
          tx.objectStore("state");

        /* SAVE HISTORY */

        if (state) {

          store.put(

            state,

            "latest"

          );

        }

        /* DELETE HISTORY */

        else {

          store.delete("latest");

        }

        tx.oncomplete = () => {

          resolve();

        };

        tx.onerror = tx.onabort = () => {

          reject(tx.error);

        };

      }

    );

  } finally {

    db.close();

  }

}

/* ==================================================
   READ FILE AS BASE64
================================================== */

export function readFile(

  file: File

): Promise<string> {

  return new Promise(

    (resolve, reject) => {

      const reader = new FileReader();

      reader.onload = () => {

        if (
          typeof reader.result === "string"
        ) {

          resolve(reader.result);

        } else {

          reject(
            new Error(
              "File tidak terbaca."
            )
          );

        }

      };

      reader.onerror = () => {

        reject(
          new Error(
            "File tidak terbaca."
          )
        );

      };

      reader.readAsDataURL(file);

    }

  );

}

/* ==================================================
   EXTRACT IMAGE OR DOCUMENT
================================================== */

export async function extractAttachment(

  file: File

): Promise<Attachment> {

  /* =========================================
     CHECK EMPTY FILE
  ========================================= */

  if (!file.size) {

    throw new Error(
      "File kosong."
    );

  }

  /* =========================================
     IMAGE PROCESSING
  ========================================= */

  if (

    [
      "image/jpeg",
      "image/png",
      "image/webp",
    ].includes(file.type)

  ) {

    /* CHECK IMAGE SIZE */

    if (file.size > LIMITS.image) {

      throw new Error(
        "Gambar maksimal 2 MB."
      );

    }

    /* CONVERT IMAGE TO BASE64 */

    const dataUrl =
      await readFile(file);

    /* VALIDATE IMAGE DECODING */

    await new Promise<void>(

      (resolve, reject) => {

        const img = new Image();

        img.onload = () => {

          if (
            img.width * img.height >
            25_000_000
          ) {

            reject(
              new Error(
                "Resolusi gambar terlalu besar (maks. 25 MP)."
              )
            );

          } else {

            resolve();

          }

        };

        img.onerror = () => {

          reject(
            new Error(
              "Gambar tidak dapat dibuka."
            )
          );

        };

        img.src = dataUrl;

      }

    );

    /* RETURN IMAGE ATTACHMENT */

    return {

      kind: "image",

      name:
        file.name ||
        "gambar.png",

      size: file.size,

      dataUrl,

    };

  }

  /* =========================================
     DOCUMENT SIZE VALIDATION
  ========================================= */

  if (
    file.size > LIMITS.document
  ) {

    throw new Error(
      "Dokumen maksimal 8 MB."
    );

  }

  let text = "";

  let truncated = false;

  /* =========================================
     PDF DOCUMENT PROCESSING
  ========================================= */

  if (/\.pdf$/i.test(file.name)) {

    /* LOAD PDF.JS */

    const pdfjs =
      await import("pdfjs-dist");

    /* CONFIGURE PDF WORKER */

    pdfjs.GlobalWorkerOptions.workerSrc =

      (
        process.env
          .NEXT_PUBLIC_NEXA_BASE_PATH ||
        ""
      ) +

      "/nexa/pdf.worker.min.mjs";

    /* LOAD PDF FILE */

    const loading = pdfjs.getDocument({

      data: new Uint8Array(
        await file.arrayBuffer()
      ),

    });

    try {

      const doc =
        await loading.promise;

      /* MAXIMUM 25 PAGES */

      const pageLimit = Math.min(

        doc.numPages,

        25

      );

      /* EXTRACT TEXT FROM EACH PAGE */

      for (

        let page = 1;

        page <= pageLimit;

        page++

      ) {

        const p =
          await doc.getPage(page);

        const content =
          await p.getTextContent();

        text +=

          "\n[Halaman " +

          page +

          "]\n" +

          content.items
            .map((item) =>

              "str" in item

                ? item.str +
                  (
                    item.hasEOL
                      ? "\n"
                      : " "
                  )

                : ""

            )
            .join("") +

          "\n";

        /* LIMIT DOCUMENT CHARACTERS */

        if (
          text.length >=
          LIMITS.documentChars
        ) {

          truncated =

            page < doc.numPages ||

            text.length >
              LIMITS.documentChars;

          break;

        }

      }

      /* MARK LONG PDF AS TRUNCATED */

      if (
        doc.numPages > pageLimit
      ) {

        truncated = true;

      }

      /* CHECK SCANNED PDF */

      if (

        !text
          .replace(
            /\[Halaman \d+\]/g,
            ""
          )
          .trim()

      ) {

        throw new Error(

          "PDF tidak memiliki teks yang terbaca. Untuk hasil scan, gunakan screenshot dan Nexa Vision."

        );

      }

    } finally {

      await loading.destroy();

    }

  }

  /* =========================================
     WORD DOCUMENT PROCESSING
  ========================================= */

  else if (
    /\.docx$/i.test(file.name)
  ) {

    const mammoth =
      await import("mammoth");

    const result =
      await mammoth.extractRawText({

        arrayBuffer:
          await file.arrayBuffer(),

      });

    text = result.value;

  }

  /* =========================================
     TXT, CSV AND MARKDOWN
  ========================================= */

  else if (

    /\.(txt|csv|md)$/i.test(file.name)

  ) {

    text = await file.text();

  }

  /* =========================================
     UNSUPPORTED DOCUMENT FORMAT
  ========================================= */

  else {

    throw new Error(

      "Gunakan PDF, DOCX, TXT, CSV, atau gambar JPG/PNG/WEBP."

    );

  }

  /* =========================================
     VALIDATE EXTRACTED TEXT
  ========================================= */

  if (!text.trim()) {

    throw new Error(

      "Tidak ada teks yang terbaca dalam dokumen."

    );

  }

  truncated ||=

    text.length >
    LIMITS.documentChars;

  /* =========================================
     RETURN DOCUMENT ATTACHMENT
  ========================================= */

  return {

    kind: "document",

    name: file.name,

    size: file.size,

    text: text.slice(

      0,

      LIMITS.documentChars

    ),

    truncated,

  };

}

/* ==================================================
   DOWNLOAD BLOB FILE
================================================== */

export function saveBlob(

  blob: Blob,

  name: string

): void {

  /* CREATE TEMPORARY OBJECT URL */

  const url =
    URL.createObjectURL(blob);

  /* CREATE DOWNLOAD LINK */

  const a =
    document.createElement("a");

  a.href = url;

  a.download = name;

  document.body.appendChild(a);

  /* TRIGGER DOWNLOAD */

  a.click();

  a.remove();

  /* RELEASE OBJECT URL */

  setTimeout(() => {

    URL.revokeObjectURL(url);

  }, 1000);

}

/* ==================================================
   FORMAT FILE SIZE
================================================== */

export function formatSize(

  size: number

): string {

  if (size >= 1048576) {

    return (

      (size / 1048576)
        .toFixed(1) +

      " MB"

    );

  }

  return (

    Math.max(
      1,

      Math.round(size / 1024)
    ) +

    " KB"

  );

}
