
/* ==================================================
   NEXA AI - PDF WORKER SETUP
================================================== */

import {
  mkdir,
  copyFile,
} from "node:fs/promises";

import {
  resolve,
} from "node:path";

/* ==================================================
   PROJECT ROOT
================================================== */

const root = process.cwd();

/* ==================================================
   CREATE PUBLIC NEXA DIRECTORY
================================================== */

await mkdir(

  resolve(
    root,
    "public/nexa"
  ),

  {
    recursive: true,
  }

);

/* ==================================================
   COPY PDF.JS WORKER
================================================== */

await copyFile(

  resolve(
    root,
    "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"
  ),

  resolve(
    root,
    "public/nexa/pdf.worker.min.mjs"
  )

);

/* ==================================================
   SUCCESS MESSAGE
================================================== */

console.log(
  "Nexa PDF worker siap."
);
