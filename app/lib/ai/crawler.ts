
import * as cheerio from "cheerio";

/* ==================================================
   CONFIGURATION
================================================== */

const MAX_PAGES = 30;
const TIMEOUT = 25000;
const MAX_REDIRECTS = 5;
const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MIN_CONTENT_LENGTH = 50;

const USER_AGENT = "TanyaSiAziz-PortfolioBot/1.0";

const REDIRECT_STATUSES = new Set([
  301,
  302,
  303,
  307,
  308,
]);

const IGNORED_EXTENSIONS =
  /\.(pdf|jpg|jpeg|png|gif|webp|svg|zip|rar|docx?|xlsx?|pptx?|mp4|mp3|ico|woff2?|ttf|eot)$/i;

/* ==================================================
   TYPES
================================================== */

export type PortfolioPage = {
  title: string;
  url: string;
  content: string;
};

type FetchedPage = {
  html: string;
  url: string;
};

/* ==================================================
   BASE URL VALIDATION
================================================== */

function getBaseUrl(): URL {
  const configuredUrl =
    process.env.PORTFOLIO_URL?.trim() ||
    "https://zizzzdul.netlify.app/";

  let base: URL;

  try {
    base = new URL(configuredUrl);
  } catch {
    throw new Error(
      "PORTFOLIO_URL bukan URL yang valid."
    );
  }

  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username ||
    base.password
  ) {
    throw new Error(
      "PORTFOLIO_URL harus menggunakan HTTP atau HTTPS tanpa kredensial."
    );
  }

  return base;
}

/* ==================================================
   URL NORMALIZATION
================================================== */

function normalizeUrl(
  value: string,
  baseUrl: URL
): string | null {
  try {
    const url = new URL(value, baseUrl);

    if (url.origin !== baseUrl.origin) {
      return null;
    }

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return null;
    }

    if (IGNORED_EXTENSIONS.test(url.pathname)) {
      return null;
    }

    url.hash = "";
    url.search = "";

    if (url.pathname !== "/") {
      url.pathname = url.pathname.replace(/\/+$/, "");
    }

    return url.href;
  } catch {
    return null;
  }
}

/* ==================================================
   HTML RESPONSE READER
================================================== */

async function readHtmlLimited(
  response: Response
): Promise<string> {
  const contentLength = Number(
    response.headers.get("content-length")
  );

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_HTML_BYTES
  ) {
    await response.body?.cancel();

    throw new Error(
      "Ukuran halaman HTML melebihi batas."
    );
  }

  if (!response.body) {
    throw new Error(
      "Respons HTML tidak memiliki body."
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let totalBytes = 0;
  let html = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_HTML_BYTES) {
        await reader.cancel();

        throw new Error(
          "Ukuran halaman HTML melebihi batas."
        );
      }

      html += decoder.decode(value, {
        stream: true,
      });
    }

    html += decoder.decode();

    return html;
  } finally {
    reader.releaseLock();
  }
}

/* ==================================================
   SAFE HTML FETCH
================================================== */

async function fetchHtml(
  startUrl: string,
  baseUrl: URL
): Promise<FetchedPage> {
  let currentUrl = startUrl;

  for (
    let redirectCount = 0;
    redirectCount <= MAX_REDIRECTS;
    redirectCount++
  ) {
    const normalizedUrl = normalizeUrl(
      currentUrl,
      baseUrl
    );

    if (!normalizedUrl) {
      throw new Error(
        "URL halaman atau redirect tidak diizinkan."
      );
    }

    const response = await fetch(
      normalizedUrl,
      {
        method: "GET",

        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
        },

        signal: AbortSignal.timeout(TIMEOUT),

        redirect: "manual",

        cache: "no-store",
      }
    );

    /* =========================================
       HANDLE REDIRECTS BEFORE FOLLOWING
    ========================================= */

    if (REDIRECT_STATUSES.has(response.status)) {
      const location =
        response.headers.get("location");

      await response.body?.cancel();

      if (!location) {
        throw new Error(
          "Redirect tidak memiliki alamat tujuan."
        );
      }

      if (redirectCount >= MAX_REDIRECTS) {
        throw new Error(
          "Jumlah redirect melebihi batas."
        );
      }

      const redirectUrl = normalizeUrl(
        location,
        new URL(normalizedUrl)
      );

      if (!redirectUrl) {
        throw new Error(
          "Redirect ke domain lain atau URL yang tidak diizinkan ditolak."
        );
      }

      currentUrl = redirectUrl;

      continue;
    }

    /* =========================================
       VALIDATE HTTP STATUS
    ========================================= */

    if (!response.ok) {
      await response.body?.cancel();

      throw new Error(
        `Halaman gagal dimuat. HTTP ${response.status}.`
      );
    }

    /* =========================================
       VALIDATE CONTENT TYPE
    ========================================= */

    const contentType =
      response.headers.get("content-type") || "";

    if (
      !contentType
        .toLowerCase()
        .includes("text/html")
    ) {
      await response.body?.cancel();

      throw new Error(
        "Respons bukan halaman HTML."
      );
    }

    /* =========================================
       READ LIMITED HTML
    ========================================= */

    const html = await readHtmlLimited(response);

    return {
      html,
      url: normalizedUrl,
    };
  }

  throw new Error(
    "Gagal mengikuti redirect halaman."
  );
}

/* ==================================================
   HTML CLEANUP
================================================== */

function extractPageContent(
  html: string
): {
  title: string;
  content: string;
  links: string[];
} {
  const $ = cheerio.load(html);

  /* =========================================
     REMOVE UNNECESSARY ELEMENTS
  ========================================= */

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

  /* =========================================
     REMOVE DECORATIVE ELEMENTS
  ========================================= */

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

  /* =========================================
     EXTRACT TITLE
  ========================================= */

  const title =
    $("main h1").first().text().trim() ||
    $("h1").first().text().trim() ||
    $("title").first().text().trim() ||
    "Portofolio Abdul Aziz";

  /* =========================================
     EXTRACT MAIN CONTENT
  ========================================= */

  const mainContent =
    $("main").text().trim() ||
    $("article").text().trim() ||
    $("body").text().trim();

  const content = mainContent
    .replace(/\s+/g, " ")
    .trim();

  /* =========================================
     EXTRACT LINKS
  ========================================= */

  const links = $("a[href]")
    .map((_, element) => {
      return $(element).attr("href") || null;
    })
    .get()
    .filter(
      (link): link is string =>
        typeof link === "string" &&
        link.trim().length > 0
    );

  return {
    title,
    content,
    links,
  };
}

/* ==================================================
   PORTFOLIO CRAWLER
================================================== */

export async function crawlPortfolio(): Promise<PortfolioPage[]> {
  const base = getBaseUrl();

  const startUrl = normalizeUrl(
    base.href,
    base
  );

  if (!startUrl) {
    throw new Error(
      "URL utama portofolio tidak valid."
    );
  }

  const visited = new Set<string>();
  const pages: PortfolioPage[] = [];

  /* =========================================
     RECURSIVE CRAWLER
  ========================================= */

  async function crawl(url: string): Promise<void> {
    const normalizedUrl = normalizeUrl(
      url,
      base
    );

    if (!normalizedUrl) return;

    if (visited.has(normalizedUrl)) return;

    if (visited.size >= MAX_PAGES) return;

    visited.add(normalizedUrl);

    try {
      console.log(
        "Mengunjungi:",
        normalizedUrl
      );

      /* =====================================
         FETCH HTML SAFELY
      ===================================== */

      const fetched = await fetchHtml(
        normalizedUrl,
        base
      );

      const finalUrl = new URL(fetched.url);

      /* =====================================
         EXTRACT PAGE CONTENT
      ===================================== */

      const extracted = extractPageContent(
        fetched.html
      );

      if (
        extracted.content.length >=
        MIN_CONTENT_LENGTH
      ) {
        pages.push({
          title: extracted.title,
          url: fetched.url,
          content: extracted.content,
        });

        console.log(
          "Berhasil mengambil:",
          extracted.title
        );
      } else {
        console.warn(
          "Konten terlalu sedikit:",
          fetched.url
        );
      }

      /* =====================================
         NORMALIZE INTERNAL LINKS
      ===================================== */

      const uniqueLinks = new Set<string>();

      for (const href of extracted.links) {
        const link = normalizeUrl(
          href,
          finalUrl
        );

        if (
          link &&
          !visited.has(link)
        ) {
          uniqueLinks.add(link);
        }
      }

      /* =====================================
         CRAWL INTERNAL PAGES
      ===================================== */

      for (const link of uniqueLinks) {
        if (visited.size >= MAX_PAGES) {
          break;
        }

        await crawl(link);
      }

    } catch (error) {
      console.error(
        "Crawler gagal:",
        normalizedUrl
      );

      console.error(
        error instanceof Error
          ? error.message
          : "Kesalahan tidak diketahui."
      );
    }
  }

  /* =========================================
     START CRAWLING
  ========================================= */

  console.log("================================");
  console.log("       TANYA SI AZIZ CRAWLER");
  console.log("================================");

  console.log("Domain:", base.origin);
  console.log("URL awal:", startUrl);
  console.log("Maksimal halaman:", MAX_PAGES);
  console.log(
    "Maksimal ukuran HTML:",
    MAX_HTML_BYTES / 1024 / 1024,
    "MB"
  );

  await crawl(startUrl);

  /* =========================================
     CRAWLING SUMMARY
  ========================================= */

  console.log("\nCrawling selesai.");

  console.log(
    "Total halaman berhasil:",
    pages.length
  );

  console.log(
    "Total URL dikunjungi:",
    visited.size
  );

  return pages;
}
