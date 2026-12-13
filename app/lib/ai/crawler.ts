
import * as cheerio from "cheerio";

const MAX_PAGES = 30;
const TIMEOUT = 25000;

export type PortfolioPage = {
  title: string;
  url: string;
  content: string;
};

function getBaseUrl(): URL {
  const configuredUrl =
    process.env.PORTFOLIO_URL?.trim() ||
    "https://zizzzdul.netlify.app/";

  const base = new URL(configuredUrl);

  if (!["http:", "https:"].includes(base.protocol)) {
    throw new Error("PORTFOLIO_URL harus menggunakan HTTP atau HTTPS.");
  }

  return base;
}

function normalizeUrl(
  value: string,
  baseUrl: URL
): string | null {
  try {
    const url = new URL(value, baseUrl);

    if (url.origin !== baseUrl.origin) return null;

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    // Abaikan file non-HTML.
    if (
      /\.(pdf|jpg|jpeg|png|gif|webp|svg|zip|rar|docx?|xlsx?|pptx?|mp4|mp3)$/i.test(
        url.pathname
      )
    ) {
      return null;
    }

    url.hash = "";
    url.search = "";

    // Hilangkan slash terakhir agar URL tidak terduplikasi.
    if (url.pathname !== "/") {
      url.pathname = url.pathname.replace(/\/+$/, "");
    }

    return url.href;
  } catch {
    return null;
  }
}

export async function crawlPortfolio(): Promise<PortfolioPage[]> {
  const base = getBaseUrl();
  const startUrl = normalizeUrl(base.href, base);

  if (!startUrl) {
    throw new Error("URL utama portofolio tidak valid.");
  }

  const visited = new Set<string>();
  const pages: PortfolioPage[] = [];

  async function crawl(url: string): Promise<void> {
    if (visited.has(url)) return;
    if (visited.size >= MAX_PAGES) return;

    visited.add(url);

    try {
      console.log("Mengunjungi:", url);

      const response = await fetch(url, {
        headers: {
          "User-Agent": "TanyaSiAziz-PortfolioBot/1.0",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(TIMEOUT),
        redirect: "follow",
        cache: "no-store",
      });

      if (!response.ok) {
        console.warn(
          "Halaman gagal:",
          url,
          response.status
        );
        return;
      }

      const finalUrl = new URL(response.url);

      if (finalUrl.origin !== base.origin) {
        console.warn("Redirect ke domain lain diabaikan:", url);
        return;
      }

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("text/html")) {
        console.warn("Bukan halaman HTML:", url);
        return;
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Hapus elemen yang tidak dibutuhkan.
      $(
        [
          "script",
          "style",
          "noscript",
          "iframe",
          "svg",
          "canvas",
          "video",
          "audio",
          "nav",
          "footer",
          "header",
          "button",
          "form",
          "[hidden]",
          "[aria-hidden='true']",
        ].join(",")
      ).remove();

      // Hapus elemen dekoratif dan navigasi tambahan.
      $(
        [
          ".navbar",
          ".navigation",
          ".menu",
          ".sidebar",
          ".cookie-banner",
          ".social-links",
        ].join(",")
      ).remove();

      const title =
        $("main h1").first().text().trim() ||
        $("h1").first().text().trim() ||
        $("title").first().text().trim() ||
        "Portofolio Abdul Aziz";

      const mainContent =
        $("main").text().trim() ||
        $("article").text().trim() ||
        $("body").text().trim();

      const content = mainContent
        .replace(/\s+/g, " ")
        .trim();

      if (content.length > 50) {
        const normalizedPageUrl = normalizeUrl(
          response.url || url,
          base
        );

        pages.push({
          title,
          url: normalizedPageUrl || url,
          content,
        });

        console.log("Berhasil mengambil:", title);
      } else {
        console.warn("Konten terlalu sedikit:", url);
      }

      // Ambil semua link internal.
      const links = $("a[href]")
        .map((_, element) => {
          const href = $(element).attr("href");

          if (!href) return null;

          return normalizeUrl(href, base);
        })
        .get()
        .filter(
          (link): link is string => link !== null
        );

      const uniqueLinks = [...new Set(links)];

      for (const link of uniqueLinks) {
        if (visited.size >= MAX_PAGES) break;

        await crawl(link);
      }
    } catch (error) {
      console.error("Crawler gagal:", url);

      console.error(
        error instanceof Error
          ? error.message
          : error
      );
    }
  }

  console.log("================================");
  console.log("       TANYA SI AZIZ CRAWLER");
  console.log("================================");
  console.log("Domain:", base.origin);
  console.log("URL awal:", startUrl);
  console.log("Maksimal halaman:", MAX_PAGES);

  await crawl(startUrl);

  console.log("\nCrawling selesai.");
  console.log("Total halaman berhasil:", pages.length);
  console.log("Total URL dikunjungi:", visited.size);

  return pages;
}
