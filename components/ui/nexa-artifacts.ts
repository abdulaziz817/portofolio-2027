
import { ACTIONS } from "@/app/lib/ai/nexa-types";
import { saveBlob } from "./nexa-client";

/* =========================================================
   NEXA ARTIFACT ENGINE
   Version 2.1.0
   Professional document generation
========================================================= */

type Cell = string | number | boolean | null;

export type ChartSeries = {
  key: string;
  name: string;
};

export type ChartDataPoint = {
  label: string;
  /**
   * Nilai seri pertama. Dipertahankan agar grafik format lama
   * dan komponen yang masih membaca `value` tetap kompatibel.
   */
  value: number;
  [key: string]: string | number;
};

export type ChartSpec = {
  title: string;
  type: "bar" | "line" | "pie";
  unit: string;
  /** Seri tambahan untuk grafik perbandingan multi-seri. */
  series?: ChartSeries[];
  data: ChartDataPoint[];
};

export type FileSpec = {
  name: string;
  title: string;
  format: "pdf" | "docx" | "txt" | "csv" | "xlsx";
  text?: string;
  rows?: Cell[][];
};

export type Block =
  | { type: "markdown"; content: string }
  | { type: "chart"; content: ChartSpec }
  | { type: "preview"; content: string }
  | { type: "file"; content: FileSpec }
  | { type: "action"; content: (keyof typeof ACTIONS)[] };

/* =========================================================
   GENERAL HELPERS
========================================================= */

function cleanFileName(value: string): string {
  return (
    value
      .replace(/\.[a-z0-9]+$/i, "")
      .replace(/[^a-zA-Z0-9 _-]/g, "_")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 80)
      .replace(/^-|-$/g, "") || "nexa-document"
  );
}

function cleanInlineMarkdown(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "[$1]")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
    .replace(/<https?:\/\/([^>]+)>/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1")
    .replace(/(?<!_)_([^_\n]+)_(?!_)/g, "$1")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/\\([*_`#])/g, "$1")
    .trim();
}

function normalizeText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/\t/g, "    ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function isHorizontalRule(line: string): boolean {
  return /^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line);
}

/* =========================================================
   VALIDATE CHART AND FILE DATA
========================================================= */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseChart(raw: unknown): ChartSpec | null {
  if (!isRecord(raw)) return null;

  const type = raw.type;
  const sourceData = raw.data;

  if (
    (type !== "bar" && type !== "line" && type !== "pie") ||
    !Array.isArray(sourceData) ||
    sourceData.length === 0 ||
    sourceData.length > 50
  ) {
    return null;
  }

  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim().slice(0, 120)
      : "Grafik";
  const unit =
    typeof raw.unit === "string"
      ? raw.unit.trim().slice(0, 40)
      : "";

  // Format lama: setiap titik memiliki { label, value }.
  // Format baru: setiap titik memiliki label dan nilai untuk
  // setiap key seri, misalnya { label: "2020", btc: 100, gold: 80 }.
  const rawSeries = raw.series;
  let series: ChartSeries[] | undefined;

  if (rawSeries !== undefined) {
    if (
      !Array.isArray(rawSeries) ||
      rawSeries.length === 0 ||
      rawSeries.length > 8
    ) {
      return null;
    }

    const seenKeys = new Set<string>();
    const parsedSeries: ChartSeries[] = [];

    for (const item of rawSeries) {
      if (
        !isRecord(item) ||
        typeof item.key !== "string" ||
        !/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(item.key) ||
        typeof item.name !== "string" ||
        !item.name.trim() ||
        item.name.length > 80 ||
        seenKeys.has(item.key)
      ) {
        return null;
      }

      seenKeys.add(item.key);
      parsedSeries.push({
        key: item.key,
        name: item.name.trim(),
      });
    }

    // Pie chart merepresentasikan satu kumpulan bagian, bukan
    // beberapa seri yang saling dibandingkan.
    if (type === "pie" && parsedSeries.length !== 1) {
      return null;
    }

    series = parsedSeries;
  }

  const data: ChartDataPoint[] = [];

  for (const item of sourceData) {
    if (
      !isRecord(item) ||
      typeof item.label !== "string" ||
      !item.label.trim() ||
      item.label.length > 500
    ) {
      return null;
    }

    if (!series) {
      if (
        typeof item.value !== "number" ||
        !Number.isFinite(item.value)
      ) {
        return null;
      }

      data.push({
        label: item.label.trim().slice(0, 80),
        value: item.value,
      });
      continue;
    }

    const point: ChartDataPoint = {
      label: item.label.trim().slice(0, 80),
      // Compatibility field for the current single-series renderer.
      value: 0,
    };

    for (const currentSeries of series) {
      const value = item[currentSeries.key];

      if (typeof value !== "number" || !Number.isFinite(value)) {
        return null;
      }

      point[currentSeries.key] = value;
    }

    point.value = item[series[0].key] as number;
    data.push(point);
  }

  if (
    type === "pie" &&
    (data.some((item) => item.value < 0) ||
      !data.some((item) => item.value > 0))
  ) {
    return null;
  }

  return {
    title,
    type,
    unit,
    ...(series ? { series } : {}),
    data,
  };
}

export function parseFile(raw: unknown): FileSpec | null {
  if (!isRecord(raw)) return null;

  const format = raw.format;
  if (
    format !== "pdf" &&
    format !== "docx" &&
    format !== "txt" &&
    format !== "xlsx" &&
    format !== "csv"
  ) {
    return null;
  }

  const base: Pick<FileSpec, "name" | "title" | "format"> = {
    name: cleanFileName(
      typeof raw.name === "string" ? raw.name : "nexa-file"
    ),
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title.trim().slice(0, 150)
        : "Dokumen Nexa",
    format,
  };

  if (format === "xlsx" || format === "csv") {
    if (
      !Array.isArray(raw.rows) ||
      raw.rows.length === 0 ||
      raw.rows.length > 100
    ) {
      return null;
    }

    let totalCharacters = 0;
    let totalCells = 0;

    for (const row of raw.rows) {
      if (!Array.isArray(row) || row.length === 0 || row.length > 12) {
        return null;
      }

      totalCells += row.length;
      if (totalCells > 1200) return null;

      for (const value of row) {
        if (
          value !== null &&
          typeof value !== "boolean" &&
          typeof value !== "string" &&
          typeof value !== "number"
        ) {
          return null;
        }

        if (typeof value === "number" && !Number.isFinite(value)) {
          return null;
        }

        if (typeof value === "string") {
          if (value.length > 1500) return null;
          totalCharacters += value.length;
          if (totalCharacters > 50000) return null;
        }
      }
    }

    return {
      ...base,
      rows: raw.rows as Cell[][],
    };
  }

  if (
    typeof raw.text !== "string" ||
    !raw.text.trim() ||
    raw.text.length > 25000
  ) {
    return null;
  }

  return {
    ...base,
    text: normalizeText(raw.text),
  };
}

/* =========================================================
   PARSE AI ARTIFACT BLOCKS
========================================================= */

export function splitBlocks(answer: string): Block[] {
  const blocks: Block[] = [];

  const re =
    /^```(nexa-chart|nexa-preview|nexa-file|nexa-action)[^\S\n]*\n([\s\S]*?)^\s*```[ \t]*(?:\n|$)/gm;

  let position = 0;

  for (const match of answer.matchAll(re)) {
    const start = match.index!;

    if (start > position) {
      blocks.push({
        type: "markdown",
        content: answer.slice(position, start),
      });
    }

    let parsed: Block | null = null;

    try {
      if (match[1] === "nexa-preview") {
        if (
          match[2].length <= 80000 &&
          /<(?:[a-z][a-z0-9:-]*)(?:\s|\/?>)/i.test(match[2])
        ) {
          parsed = {
            type: "preview",
            content: match[2],
          };
        }
      } else {
        const data: unknown = JSON.parse(match[2]);

        if (match[1] === "nexa-chart") {
          const chart = parseChart(data);

          if (chart) {
            parsed = { type: "chart", content: chart };
          }
        }

        if (match[1] === "nexa-file") {
          const file = parseFile(data);

          if (file) {
            parsed = { type: "file", content: file };
          }
        }

        if (
          match[1] === "nexa-action" &&
          isRecord(data) &&
          Array.isArray(data.ids)
        ) {
          const ids = Array.from(
            new Set(
              data.ids.filter(
                (v: unknown) =>
                  typeof v === "string" &&
                  Object.prototype.hasOwnProperty.call(ACTIONS, v)
              )
            )
          ) as (keyof typeof ACTIONS)[];

          if (ids.length) {
            parsed = {
              type: "action",
              content: ids.slice(0, 5),
            };
          }
        }
      }
    } catch {
      // Invalid artifacts remain ordinary Markdown.
    }

    blocks.push(
      parsed || {
        type: "markdown",
        content: match[0],
      }
    );

    position = start + match[0].length;
  }

  if (position < answer.length) {
    blocks.push({
      type: "markdown",
      content: answer.slice(position),
    });
  }

  return blocks;
}

/* =========================================================
   CSV SECURITY
========================================================= */

function csvCell(value: Cell): string {
  let result = String(value ?? "");

  if (
    typeof value === "string" &&
    /^[\u0000-\u0020\uFEFF]*[=+\-@]/.test(result)
  ) {
    result = "'" + result;
  }

  return `"${result.replace(/"/g, '""')}"`;
}


/* =========================================================
   PROFESSIONAL PDF ENGINE
   A4 | White Paper | Clean Typography | Balanced Layout
========================================================= */

function pdfSafeText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00A0/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[Ø][=«][^\s]*/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function pdfInline(value: string): string {
  return pdfSafeText(value)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/\\([*_`#])/g, "$1")
    .replace(/[→←]/g, "-")
    .replace(/[•●▪]/g, "-")
    .trim();
}

async function generatePDF(spec: FileSpec): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
    putOnlyUsedFonts: true,
  });

  /* -----------------------------------------
     PAGE CONFIGURATION
  ----------------------------------------- */

  const PAGE_WIDTH = 210;
  const PAGE_HEIGHT = 297;

  const MARGIN_LEFT = 20;
  const MARGIN_RIGHT = 20;
  const MARGIN_TOP = 20;
  const CONTENT_WIDTH =
    PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;

  const FOOTER_Y = PAGE_HEIGHT - 12;
  const CONTENT_BOTTOM = FOOTER_Y - 9;

  let y = MARGIN_TOP;

  /* -----------------------------------------
     DOCUMENT METADATA
  ----------------------------------------- */

  pdf.setProperties({
    title: pdfSafeText(spec.title),
    subject: "Dokumen Tanya Si Aziz",
    author: "Tanya Si Aziz",
    creator: "Nexa AI",
  });

  /* -----------------------------------------
     TEXT HELPERS
  ----------------------------------------- */

  function setFont(
    style: "normal" | "bold" | "italic",
    size: number
  ) {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    pdf.setCharSpace(0);
  }

  function measure(
    value: string,
    size: number,
    width: number
  ): string[] {
    setFont("normal", size);

    return pdf.splitTextToSize(
      value,
      width
    ) as string[];
  }

  function newPage() {
    pdf.addPage("a4", "portrait");

    // Explicitly keep the entire paper white.
    pdf.setFillColor(255, 255, 255);
    pdf.rect(
      0,
      0,
      PAGE_WIDTH,
      PAGE_HEIGHT,
      "F"
    );

    y = MARGIN_TOP;
  }

  function ensureSpace(height: number) {
    if (y + height > CONTENT_BOTTOM) {
      newPage();
    }
  }

  /* -----------------------------------------
     DOCUMENT TITLE
  ----------------------------------------- */

  function renderTitle() {
    const title = pdfSafeText(spec.title);

    setFont("bold", 19);
    pdf.setTextColor(28, 35, 45);

    const lines = pdf.splitTextToSize(
      title,
      CONTENT_WIDTH
    ) as string[];

    for (const line of lines) {
      ensureSpace(9);

      pdf.setCharSpace(0);
      pdf.text(
        line,
        MARGIN_LEFT,
        y
      );

      y += 9;
    }

    y += 3;

    pdf.setDrawColor(215, 220, 227);
    pdf.setLineWidth(0.35);

    pdf.line(
      MARGIN_LEFT,
      y,
      PAGE_WIDTH - MARGIN_RIGHT,
      y
    );

    y += 9;
  }

  /* -----------------------------------------
     SECTION HEADING
  ----------------------------------------- */

  function renderHeading(
    value: string,
    level: number
  ) {
    const sizes = [16, 13, 11.5];
    const spacing = [10, 8, 7];

    const size = sizes[level - 1] || 11;
    const lineHeight = spacing[level - 1] || 7;

    const headingText = pdfInline(value);

    const lines = measure(
      headingText,
      size,
      CONTENT_WIDTH
    );

    const estimatedHeight =
      lines.length * lineHeight + 8;

    ensureSpace(estimatedHeight);

    y += 3;

    setFont("bold", size);
    pdf.setTextColor(32, 41, 54);

    for (const line of lines) {
      ensureSpace(lineHeight + 2);
      pdf.setCharSpace(0);
      pdf.text(line, MARGIN_LEFT, y);
      y += lineHeight;
    }

    if (level === 1) {
      y += 1;

      pdf.setDrawColor(224, 228, 234);
      pdf.setLineWidth(0.25);

      pdf.line(
        MARGIN_LEFT,
        y,
        PAGE_WIDTH - MARGIN_RIGHT,
        y
      );
    }

    y += level === 1 ? 5 : 3;
  }

  /* -----------------------------------------
     PARAGRAPH
  ----------------------------------------- */

  function renderParagraph(value: string) {
    const text = pdfInline(value);

    if (!text) return;

    const fontSize = 10.5;
    const lineHeight = 5.4;

    const lines = measure(
      text,
      fontSize,
      CONTENT_WIDTH
    );

    ensureSpace(
      lines.length * lineHeight + 3
    );

    setFont("normal", fontSize);
    pdf.setTextColor(55, 62, 72);

    for (const line of lines) {
      ensureSpace(lineHeight);

      pdf.setCharSpace(0);

      pdf.text(
        line,
        MARGIN_LEFT,
        y
      );

      y += lineHeight;
    }

    y += 3;
  }

  /* -----------------------------------------
     BULLET LIST
  ----------------------------------------- */

  function renderBullet(
    value: string,
    number?: string
  ) {
    const text = pdfInline(value);

    const fontSize = 10.2;
    const lineHeight = 5.2;

    const indent = 7;
    const bulletWidth = 5;

    const lines = measure(
      text,
      fontSize,
      CONTENT_WIDTH - indent
    );

    ensureSpace(
      lines.length * lineHeight + 3
    );

    setFont("normal", fontSize);
    pdf.setTextColor(55, 62, 72);

    if (number) {
      setFont("bold", fontSize);

      pdf.text(
        number,
        MARGIN_LEFT + 1,
        y
      );

      setFont("normal", fontSize);
    } else {
      pdf.setFillColor(75, 82, 94);

      pdf.circle(
        MARGIN_LEFT + 2,
        y - 1,
        0.65,
        "F"
      );
    }

    for (const line of lines) {
      ensureSpace(lineHeight);

      pdf.setCharSpace(0);

      pdf.text(
        line,
        MARGIN_LEFT + indent + bulletWidth,
        y
      );

      y += lineHeight;
    }

    y += 1.5;
  }

  /* -----------------------------------------
     BLOCKQUOTE
  ----------------------------------------- */

  function renderQuote(value: string) {
    const text = pdfInline(value);
    if (!text) return;

    const size = 10;
    const lines = measure(text, size, CONTENT_WIDTH - 12);
    const lineHeight = 5.3;
    const padding = 5;
    const maxLinesPerPage = Math.max(
      1,
      Math.floor((CONTENT_BOTTOM - MARGIN_TOP - padding * 2 - 3) / lineHeight)
    );

    for (let offset = 0; offset < lines.length; offset += maxLinesPerPage) {
      const pageLines = lines.slice(offset, offset + maxLinesPerPage);
      const height = pageLines.length * lineHeight + padding * 2;
      ensureSpace(height + 3);

      pdf.setFillColor(248, 249, 251);
      pdf.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, height, 2, 2, "F");

      pdf.setFillColor(100, 112, 130);
      pdf.roundedRect(MARGIN_LEFT, y, 1.1, height, 0.5, 0.5, "F");

      setFont("italic", size);
      pdf.setTextColor(75, 82, 94);

      let textY = y + padding + 3;
      for (const line of pageLines) {
        pdf.setCharSpace(0);
        pdf.text(line, MARGIN_LEFT + 6, textY);
        textY += lineHeight;
      }

      y += height + 5;
    }
  }

  /* -----------------------------------------
     TABLE
  ----------------------------------------- */

  function renderTable(rows: string[][]) {
    if (!rows.length) return;

    const columnCount = Math.min(
      8,
      Math.max(...rows.map((row) => row.length))
    );
    const columnWidth = CONTENT_WIDTH / columnCount;
    const paddingX = 3;
    const paddingY = 3;
    const fontSize = 8.8;
    const lineHeight = 4.5;
    const maxLinesPerPage = Math.max(
      1,
      Math.floor((CONTENT_BOTTOM - MARGIN_TOP - paddingY * 2) / lineHeight)
    );

    rows.forEach((row, rowIndex) => {
      const cells = Array.from(
        { length: columnCount },
        (_, i) => pdfInline(row[i] || "")
      );
      const wrapped = cells.map((cell) => {
        setFont(rowIndex === 0 ? "bold" : "normal", fontSize);
        return pdf.splitTextToSize(
          cell,
          columnWidth - paddingX * 2
        ) as string[];
      });
      const maxLines = Math.max(1, ...wrapped.map((item) => item.length));

      for (let offset = 0; offset < maxLines; offset += maxLinesPerPage) {
        const segmentLineCount = Math.min(maxLinesPerPage, maxLines - offset);
        const rowHeight = segmentLineCount * lineHeight + paddingY * 2;
        ensureSpace(rowHeight);

        pdf.setFillColor(
          rowIndex === 0 ? 243 : 255,
          rowIndex === 0 ? 245 : 255,
          rowIndex === 0 ? 248 : 255
        );
        pdf.setDrawColor(215, 220, 227);
        pdf.setLineWidth(0.22);
        pdf.rect(MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight, "FD");

        for (let col = 0; col < columnCount; col++) {
          const x = MARGIN_LEFT + col * columnWidth;
          if (col > 0) {
            pdf.line(x, y, x, y + rowHeight);
          }

          setFont(rowIndex === 0 ? "bold" : "normal", fontSize);
          pdf.setTextColor(
            rowIndex === 0 ? 38 : 62,
            rowIndex === 0 ? 48 : 70,
            rowIndex === 0 ? 60 : 82
          );

          const visibleLines = wrapped[col].slice(
            offset,
            offset + segmentLineCount
          );
          visibleLines.forEach((line, lineIndex) => {
            pdf.setCharSpace(0);
            pdf.text(
              line,
              x + paddingX,
              y + paddingY + 3.1 + lineIndex * lineHeight
            );
          });
        }

        y += rowHeight;
      }
    });

    y += 5;
  }

  /* -----------------------------------------
     CODE BLOCK
  ----------------------------------------- */

  function renderCode(value: string) {
    const sourceLines = value.split("\n");
    const fontSize = 8;
    const lineHeight = 4.3;
    const maxLinesPerPage = Math.max(
      1,
      Math.floor((CONTENT_BOTTOM - MARGIN_TOP - 5) / lineHeight)
    );

    for (const rawLine of sourceLines) {
      const line = pdfSafeText(rawLine) || " ";
      setFont("normal", fontSize);
      const wrapped = pdf.splitTextToSize(
        line,
        CONTENT_WIDTH - 8
      ) as string[];
      const safeLines = wrapped.length ? wrapped : [" "];

      for (let offset = 0; offset < safeLines.length; offset += maxLinesPerPage) {
        const pageLines = safeLines.slice(offset, offset + maxLinesPerPage);
        const height = pageLines.length * lineHeight + 5;
        ensureSpace(height);

        pdf.setFillColor(247, 248, 250);
        pdf.roundedRect(
          MARGIN_LEFT,
          y,
          CONTENT_WIDTH,
          height,
          1.5,
          1.5,
          "F"
        );

        setFont("normal", fontSize);
        pdf.setTextColor(60, 67, 78);
        pageLines.forEach((item, index) => {
          pdf.setCharSpace(0);
          pdf.text(item, MARGIN_LEFT + 4, y + 4 + index * lineHeight);
        });

        y += height + 1;
      }
    }

    y += 3;
  }

  /* -----------------------------------------
     MARKDOWN CONTENT
  ----------------------------------------- */

  function isRule(line: string) {
    return /^\s*(---+|___+|\*\*\*+)\s*$/.test(line);
  }

  function isTableSeparator(line: string) {
    return /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(line);
  }

  function splitTable(line: string) {
    return line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split(/(?<!\\)\|/)
      .map((item) =>
        item.replace(/\\\|/g, "|").trim()
      );
  }

  function renderContent() {
    const lines = pdfSafeText(
      spec.text || ""
    ).split("\n");

    let i = 0;
    let codeMode = false;
    let codeLines: string[] = [];

    while (i < lines.length) {
      const raw = lines[i];
      const line = raw.trim();

      if (line.startsWith("```")) {
        if (!codeMode) {
          codeMode = true;
          codeLines = [];
        } else {
          renderCode(codeLines.join("\n"));
          codeMode = false;
          codeLines = [];
        }

        i++;
        continue;
      }

      if (codeMode) {
        codeLines.push(raw);
        i++;
        continue;
      }

      if (!line) {
        y += 2;
        i++;
        continue;
      }

      // Table
      if (
        line.includes("|") &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      ) {
        const rows = [splitTable(raw)];

        i += 2;

        while (
          i < lines.length &&
          lines[i].includes("|")
        ) {
          rows.push(splitTable(lines[i]));
          i++;
        }

        renderTable(rows);
        continue;
      }

      // Heading
      const headingMatch = line.match(
        /^(#{1,3})\s+(.+)$/
      );

      if (headingMatch) {
        renderHeading(
          headingMatch[2],
          headingMatch[1].length
        );

        i++;
        continue;
      }

      // Horizontal rule
      if (isRule(line)) {
        ensureSpace(7);

        pdf.setDrawColor(220, 224, 230);

        pdf.line(
          MARGIN_LEFT,
          y,
          PAGE_WIDTH - MARGIN_RIGHT,
          y
        );

        y += 7;
        i++;
        continue;
      }

      // Blockquote
      if (line.startsWith(">")) {
        const quoteLines: string[] = [];

        while (
          i < lines.length &&
          lines[i].trim().startsWith(">")
        ) {
          quoteLines.push(
            lines[i].trim().replace(/^>\s?/, "")
          );

          i++;
        }

        renderQuote(quoteLines.join(" "));
        continue;
      }

      // Bullet
      const bulletMatch = line.match(
        /^[-*+]\s+(.+)$/
      );

      if (bulletMatch) {
        renderBullet(bulletMatch[1]);
        i++;
        continue;
      }

      // Numbering
      const numberMatch = line.match(
        /^(\d+)[.)]\s+(.+)$/
      );

      if (numberMatch) {
        renderBullet(
          numberMatch[2],
          `${numberMatch[1]}.`
        );

        i++;
        continue;
      }

      // Normal paragraph
      const paragraphLines = [raw];

      i++;

      while (i < lines.length) {
        const next = lines[i].trim();

        if (
          !next ||
          /^#{1,3}\s/.test(next) ||
          /^[-*+]\s/.test(next) ||
          /^\d+[.)]\s/.test(next) ||
          next.startsWith(">") ||
          next.startsWith("```") ||
          isRule(next)
        ) {
          break;
        }

        if (
          next.includes("|") &&
          i + 1 < lines.length &&
          isTableSeparator(lines[i + 1])
        ) {
          break;
        }

        paragraphLines.push(lines[i]);
        i++;
      }

      renderParagraph(
        paragraphLines.join(" ")
      );
    }

    if (codeMode && codeLines.length) {
      renderCode(codeLines.join("\n"));
    }
  }

  /* -----------------------------------------
     RENDER DOCUMENT
  ----------------------------------------- */

  renderTitle();
  renderContent();

  /* -----------------------------------------
     PAGE FOOTER
  ----------------------------------------- */

  const totalPages = pdf.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    pdf.setPage(page);

    pdf.setDrawColor(225, 228, 233);
    pdf.setLineWidth(0.25);

    pdf.line(
      MARGIN_LEFT,
      FOOTER_Y - 5,
      PAGE_WIDTH - MARGIN_RIGHT,
      FOOTER_Y - 5
    );

    setFont("normal", 8);
    pdf.setTextColor(130, 137, 147);

    pdf.text(
      "Tanya Si Aziz",
      MARGIN_LEFT,
      FOOTER_Y
    );

    pdf.text(
      `Halaman ${page} dari ${totalPages}`,
      PAGE_WIDTH - MARGIN_RIGHT,
      FOOTER_Y,
      { align: "right" }
    );
  }

  pdf.save(
    `${cleanFileName(spec.name)}.pdf`
  );
}


/* =========================================================
   DOCX GENERATOR
   Structured headings / lists / paragraphs
========================================================= */

async function generateDOCX(spec: FileSpec): Promise<void> {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    AlignmentType,
    BorderStyle,
  } = await import("docx");

  const source = normalizeText(spec.text || "");
  const lines = source.split("\n");

  const children: InstanceType<typeof Paragraph>[] = [];

  children.push(
    new Paragraph({
      text: spec.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 360 },
    })
  );

  function inlineRuns(value: string) {
    const runs: InstanceType<typeof TextRun>[] = [];

    const pattern =
      /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|`[^`]+`)/g;

    let last = 0;

    for (const match of value.matchAll(pattern)) {
      const start = match.index!;

      if (start > last) {
        runs.push(
          new TextRun(value.slice(last, start))
        );
      }

      const token = match[0];

      const bold = token.startsWith("**") ||
        token.startsWith("__");

      const italic = token.startsWith("*") &&
        !bold;

      const code = token.startsWith("`");

      runs.push(
        new TextRun({
          text: token.replace(/^(?:\*\*|__|\*|`)|(?:\*\*|__|\*|`)$/g, ""),
          bold,
          italics: italic,
          font: code ? "Consolas" : "Arial",
        })
      );

      last = start + token.length;
    }

    if (last < value.length) {
      runs.push(new TextRun(value.slice(last)));
    }

    return runs.length
      ? runs
      : [new TextRun(cleanInlineMarkdown(value))];
  }

  let inCodeBlock = false;
  let codeLines: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();

    if (line.startsWith("```")) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLines = [];
      } else {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: codeLines.join("\n"),
                font: "Consolas",
                size: 18,
              }),
            ],
            indent: { left: 240 },
            spacing: { before: 80, after: 160 },
          })
        );
        inCodeBlock = false;
        codeLines = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(raw);
      continue;
    }

    if (!line) continue;

    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^##\s+(.+)$/);
    const h3 = line.match(/^###\s+(.+)$/);

    if (h1 || h2 || h3) {
      children.push(
        new Paragraph({
          text: cleanInlineMarkdown(
            (h1 || h2 || h3)![1]
          ),
          heading: h1
            ? HeadingLevel.HEADING_1
            : h2
              ? HeadingLevel.HEADING_2
              : HeadingLevel.HEADING_3,
          spacing: {
            before: 240,
            after: 100,
          },
        })
      );

      continue;
    }

    if (isHorizontalRule(line)) {
      children.push(
        new Paragraph({
          text: "",
          border: {
            bottom: {
              color: "DCE1E8",
              space: 1,
              style: BorderStyle.SINGLE,
              size: 4,
            },
          },
        })
      );

      continue;
    }

    const bulletMatch = line.match(/^[-*+]\s+(.+)$/);

    if (bulletMatch) {
      children.push(
        new Paragraph({
          children: inlineRuns(bulletMatch[1]),
      bullet: { level: 0 },
          spacing: { after: 80 },
        })
      );

      continue;
    }

    const orderedMatch = line.match(/^(\d+)[.)]\s+(.+)$/);

    if (orderedMatch) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `${orderedMatch[1]}. `,
              bold: true,
            }),
            ...inlineRuns(orderedMatch[2]),
          ],
          indent: { left: 360 },
          spacing: { after: 80 },
        })
      );

      continue;
    }

    if (line.startsWith(">")) {
      children.push(
        new Paragraph({
          children: inlineRuns(
            line.replace(/^>\s?/, "")
          ),
          indent: { left: 360 },
          spacing: { before: 80, after: 120 },
        })
      );

      continue;
    }

    children.push(
      new Paragraph({
        children: inlineRuns(line),
        alignment: AlignmentType.LEFT,
        spacing: {
          after: 120,
          line: 300,
        },
      })
    );
  }

  if (inCodeBlock && codeLines.length) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: codeLines.join("\n"),
            font: "Consolas",
            size: 18,
          }),
        ],
        indent: { left: 240 },
        spacing: { before: 80, after: 160 },
      })
    );
  }

  const doc = new Document({
    creator: "Tanya Si Aziz",
    title: spec.title,
    description: "Dokumen yang dibuat menggunakan Nexa AI",
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 1134,
              right: 1134,
              bottom: 1134,
              left: 1134,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);

  await saveBlob(
    blob,
    `${cleanFileName(spec.name)}.docx`
  );
}

/* =========================================================
   TXT GENERATOR
========================================================= */

async function generateTXT(spec: FileSpec): Promise<void> {
  const title = pdfSafeText(spec.title) || "Dokumen Nexa";
  const content = [
    title,
    "=".repeat(Math.min(title.length, 60)),
    "",
    normalizeText(spec.text || ""),
    "",
    "Dibuat menggunakan Tanya Si Aziz | Nexa AI",
  ].join("\n");

  const blob = new Blob(
    ["\uFEFF", content],
    {
      type: "text/plain;charset=utf-8",
    }
  );

  await saveBlob(
    blob,
    `${cleanFileName(spec.name)}.txt`
  );
}

/* =========================================================
   CSV GENERATOR
========================================================= */

async function generateCSV(spec: FileSpec): Promise<void> {
  const csv =
    "\uFEFF" +
    (spec.rows || [])
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

  const blob = new Blob(
    [csv],
    {
      type: "text/csv;charset=utf-8",
    }
  );

  await saveBlob(
    blob,
    `${cleanFileName(spec.name)}.csv`
  );
}

/* =========================================================
   XLSX GENERATOR
========================================================= */

async function generateXLSX(spec: FileSpec): Promise<void> {
  const mod = await import("exceljs");
  const ExcelJS = mod.default ?? mod;

  const workbook = new ExcelJS.Workbook();

  workbook.creator = "Tanya Si Aziz";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Nexa", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  (spec.rows || []).forEach((row) => {
    sheet.addRow(row);
  });

  const header = sheet.getRow(1);

  header.font = {
    bold: true,
    color: { argb: "FFFFFFFF" },
    size: 11,
  };

  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF263344" },
  };

  header.alignment = {
    vertical: "middle",
    horizontal: "left",
    wrapText: true,
  };

  header.height = 24;

  sheet.columns.forEach((column) => {
    column.width = 24;
  });

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      row.alignment = {
        vertical: "top",
        wrapText: true,
      };

      if (rowNumber % 2 === 0) {
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF5F7FA" },
        };
      }
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob(
    [new Uint8Array(buffer)],
    {
      type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }
  );

  await saveBlob(
    blob,
    `${cleanFileName(spec.name)}.xlsx`
  );
}

/* =========================================================
   MAIN DOWNLOAD FUNCTION
========================================================= */

export async function downloadArtifact(
  spec: FileSpec
): Promise<void> {
  const validated = parseFile(spec);
  if (!validated) {
    throw new Error("Data file tidak valid atau formatnya tidak didukung.");
  }

  const filename = cleanFileName(validated.name);

  switch (validated.format) {
    case "pdf":
      await generatePDF({
        ...validated,
        name: filename,
        text: validated.text || "",
      });
      return;

    case "docx":
      await generateDOCX({
        ...validated,
        name: filename,
        text: validated.text || "",
      });
      return;

    case "txt":
      await generateTXT({
        ...validated,
        name: filename,
      });
      return;

    case "csv":
      await generateCSV({
        ...validated,
        name: filename,
      });
      return;

    case "xlsx":
      await generateXLSX({
        ...validated,
        name: filename,
      });
      return;

    default:
      throw new Error("Format dokumen tidak didukung.");
  }
}
