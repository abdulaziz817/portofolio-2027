
import fs from "node:fs/promises";
import path from "node:path";
import { crawlPortfolio } from "../app/lib/ai/crawler";

type Chunk = {
  id: string;
  title: string;
  url: string;
  content: string;
};

function splitIntoChunks(
  title: string,
  url: string,
  content: string
): Chunk[] {
  const words = content.split(/\s+/);
  const chunks: Chunk[] = [];
  const chunkSize = 130;

  for (let i = 0; i < words.length; i += chunkSize) {
    const text = words.slice(i, i + chunkSize).join(" ").trim();

    if (!text) continue;

    chunks.push({
      id: `${Buffer.from(url).toString("base64url")}-${i}`,
      title,
      url,
      content: text,
    });
  }

  return chunks;
}

async function main() {
  console.log("================================");
  console.log("        AZIZ AI INDEXER");
  console.log("================================");

  const pages = await crawlPortfolio();

  if (pages.length === 0) {
    throw new Error(
      "Tidak ada halaman yang berhasil diambil. Periksa koneksi dan URL website."
    );
  }

  const chunks = pages.flatMap((page) =>
    splitIntoChunks(page.title, page.url, page.content)
  );

  if (chunks.length === 0) {
    throw new Error("Konten website kosong. Indexing dibatalkan.");
  }

  const output = {
    source: "https://zizzzdul.netlify.app/",
    indexedAt: new Date().toISOString(),
    totalPages: pages.length,
    totalChunks: chunks.length,
    chunks,
  };

  const outputPath = path.join(
    process.cwd(),
    "app",
    "data",
    "portfolio-index.json"
  );

  await fs.mkdir(path.dirname(outputPath), {
    recursive: true,
  });

  await fs.writeFile(
    outputPath,
    JSON.stringify(output, null, 2),
    "utf8"
  );

  console.log("\nINDEXING BERHASIL!");
  console.log("Total halaman:", pages.length);
  console.log("Total chunks:", chunks.length);
  console.log("File:", outputPath);
}

main().catch((error) => {
  console.error("\nINDEXING GAGAL:", error);
  process.exit(1);
});
