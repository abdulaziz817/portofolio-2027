
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ComponentProps } from "react";

import {
  Download,
  Code2,
  Play,
  ArrowUpRight,
  Copy,
  Check,
  FileText,
  Eye,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import {
  ACTIONS,
} from "@/app/lib/ai/nexa-types";

import {
  downloadArtifact,
  splitBlocks,
  type ChartSpec,
  type FileSpec,
} from "./nexa-artifacts";

/* ==================================================
   CONFIGURATION
================================================== */

const COLORS = [
  "#8565d7",
  "#3d8d91",
  "#e9a34d",
  "#c76587",
  "#6495db",
  "#729659",
];

const numberFormat = new Intl.NumberFormat("id-ID");

/* ==================================================
   UTILITIES
================================================== */

function safeExternalUrl(
  value?: string
): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" &&
      url.protocol !== "http:"
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function formatNumber(value: number) {
  return numberFormat.format(value);
}

/* ==================================================
   COPY BUTTON
================================================== */

function CopyButton({
  value,
  label = "Salin",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);

  const timerRef = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);

      setCopied(true);
      setError(false);

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setError(true);
      setCopied(false);

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        setError(false);
      }, 2500);
    }
  }

  return (
    <button
      type="button"
      className="nexa-small-btn nexa-copy-button"
      onClick={() => void handleCopy()}
      title="Salin ke clipboard"
      aria-label="Salin konten"
    >
      {copied ? (
        <Check size={14} />
      ) : error ? (
        <AlertCircle size={14} />
      ) : (
        <Copy size={14} />
      )}

      {copied
        ? "Tersalin"
        : error
          ? "Gagal"
          : label}
    </button>
  );
}

/* ==================================================
   MARKDOWN CODE BLOCK
================================================== */

function MarkdownCode({
  className,
  children,
  node: _node,
  ...props
}: ComponentProps<"code"> & {
  node?: unknown;
}) {
  const code = String(children ?? "").replace(/\n$/, "");

  const languageMatch = className?.match(
    /language-([\w+-]+)/
  );

  const language = languageMatch?.[1] || "code";

  const isBlock =
    Boolean(languageMatch) ||
    code.includes("\n");

  if (!isBlock) {
    return (
      <code
        className="nexa-inline-code"
        {...props}
      >
        {children}
      </code>
    );
  }

  return (
    <div className="nexa-code-block">

      <div className="nexa-code-header">

        <div className="nexa-code-language">
          <Code2 size={14} />
          <span>{language}</span>
        </div>

        <CopyButton
          value={code}
          label="Copy code"
        />

      </div>

      <pre className="nexa-code">

        <code
          className={className}
          {...props}
        >
          {code}
        </code>

      </pre>

    </div>
  );
}

/* ==================================================
   MARKDOWN RENDERER
================================================== */

function Markdown({
  content,
}: {
  content: string;
}) {
  return (
    <div className="nexa-markdown">

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{

          h1: ({ children }) => (
            <h1 className="nexa-md-h1">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="nexa-md-h2">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="nexa-md-h3">
              {children}
            </h3>
          ),

          h4: ({ children }) => (
            <h4 className="nexa-md-h4">
              {children}
            </h4>
          ),

          p: ({ children }) => (
            <p className="nexa-md-paragraph">
              {children}
            </p>
          ),

          a: ({ href, children }) => {
            const safeUrl = safeExternalUrl(href);

            if (!safeUrl) {
              return <span>{children}</span>;
            }

            return (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
                <ArrowUpRight
                  size={12}
                  className="nexa-link-icon"
                />
              </a>
            );
          },

          img: () => null,

          ul: ({ children }) => (
            <ul className="nexa-md-list">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="nexa-md-ordered">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li>{children}</li>
          ),

          blockquote: ({ children }) => (
            <blockquote className="nexa-md-quote">
              {children}
            </blockquote>
          ),

          hr: () => (
            <hr className="nexa-md-divider" />
          ),

          strong: ({ children }) => (
            <strong>{children}</strong>
          ),

          em: ({ children }) => (
            <em>{children}</em>
          ),

          del: ({ children }) => (
            <del>{children}</del>
          ),

          code: MarkdownCode,

          pre: ({ children }) => (
            <>{children}</>
          ),

          table: ({ children }) => (
            <div className="nexa-table-wrapper">
              <table className="nexa-table">
                {children}
              </table>
            </div>
          ),

          thead: ({ children }) => (
            <thead>{children}</thead>
          ),

          tbody: ({ children }) => (
            <tbody>{children}</tbody>
          ),

          tr: ({ children }) => (
            <tr>{children}</tr>
          ),

          th: ({ children }) => (
            <th>{children}</th>
          ),

          td: ({ children }) => (
            <td>{children}</td>
          ),

          input: ({ checked, type }) => {
            if (type !== "checkbox") return null;

            return (
              <input
                type="checkbox"
                checked={Boolean(checked)}
                readOnly
                disabled
                className="nexa-task-checkbox"
              />
            );
          },

        }}
      >
        {content}
      </ReactMarkdown>

    </div>
  );
}

/* ==================================================
   SMART CHART
================================================== */

function SmartChart({
  spec,
}: {
  spec: ChartSpec;
}) {
  const series = useMemo(() => {
    if (Array.isArray(spec.series) && spec.series.length > 0) {
      return spec.series.filter(
        (item) =>
          typeof item.key === "string" &&
          /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(item.key) &&
          typeof item.name === "string" &&
          item.name.trim().length > 0
      );
    }

    return [{ key: "value", name: spec.unit || "Nilai" }];
  }, [spec.series, spec.unit]);

  const [type, setType] = useState<ChartSpec["type"]>(spec.type);

  const safeData = useMemo(() => {
    if (!Array.isArray(spec.data)) return [];

    return spec.data
      .filter((item) => item && typeof item.label === "string")
      .map((item) => {
        const point: Record<string, string | number> = {
          label: item.label,
        };

        for (const itemSeries of series) {
          const rawValue = (item as Record<string, unknown>)[itemSeries.key];
          if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
            point[itemSeries.key] = rawValue;
          }
        }

        // Backward compatibility for legacy { label, value } chart data.
        if (
          series.length === 1 &&
          series[0].key === "value" &&
          typeof item.value === "number" &&
          Number.isFinite(item.value)
        ) {
          point.value = item.value;
        }

        return point;
      })
      .filter((point) =>
        series.some((itemSeries) => typeof point[itemSeries.key] === "number")
      );
  }, [spec.data, series]);

  const pieAllowed =
    series.length === 1 &&
    safeData.length > 0 &&
    safeData.every((item) => Number(item[series[0].key]) >= 0) &&
    safeData.some((item) => Number(item[series[0].key]) > 0);

  useEffect(() => {
    if (type === "pie" && !pieAllowed) {
      setType("bar");
    }
  }, [type, pieAllowed]);

  if (!safeData.length || !series.length) {
    return (
      <div className="nexa-artifact">
        <div className="nexa-empty-state">
          Data grafik tidak valid atau belum tersedia.
        </div>
      </div>
    );
  }

  const csvRows = [
    ["Label", ...series.map((item) => item.name)],
    ...safeData.map((point) => [
      String(point.label),
      ...series.map((item) =>
        typeof point[item.key] === "number" ? String(point[item.key]) : ""
      ),
    ]),
  ];

  return (
    <section className="nexa-artifact nexa-chart-card">
      <div className="nexa-artifact-head">
        <div>
          <strong>{spec.title}</strong>
          {spec.unit && (
            <div className="nexa-muted">Satuan: {spec.unit}</div>
          )}
        </div>

        <select
          aria-label="Pilih jenis grafik"
          value={type}
          onChange={(event) =>
            setType(event.target.value as ChartSpec["type"])
          }
        >
          <option value="bar">Batang</option>
          <option value="line">Garis</option>
          {pieAllowed && <option value="pie">Pie</option>}
        </select>
      </div>

      <div className="nexa-chart">
        <ResponsiveContainer width="100%" height="100%">
          {type === "pie" ? (
            <PieChart>
              <Pie
                data={safeData}
                dataKey={series[0].key}
                nameKey="label"
                outerRadius="72%"
                innerRadius="40%"
                paddingAngle={2}
                label
              >
                {safeData.map((item, index) => (
                  <Cell
                    key={`${item.label}-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => formatNumber(Number(value))}
              />
              <Legend />
            </PieChart>
          ) : type === "line" ? (
            <LineChart
              data={safeData}
              margin={{ top: 12, right: 18, left: 4, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#8884" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis tick={{ fontSize: 11 }} width={65} />
              <Tooltip
                formatter={(value) => formatNumber(Number(value))}
              />
              <Legend />
              {series.map((item, index) => (
                <Line
                  key={item.key}
                  type="monotone"
                  dataKey={item.key}
                  name={item.name}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2.5}
                  activeDot={{ r: 6 }}
                  dot={{ r: 3 }}
                  connectNulls
                />
              ))}
            </LineChart>
          ) : (
            <BarChart
              data={safeData}
              margin={{ top: 12, right: 18, left: 4, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#8884" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis tick={{ fontSize: 11 }} width={65} />
              <Tooltip
                formatter={(value) => formatNumber(Number(value))}
              />
              <Legend />
              {series.map((item, index) => (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  name={item.name}
                  fill={COLORS[index % COLORS.length]}
                  radius={[5, 5, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      <details className="nexa-chart-data">
        <summary>Lihat data grafik ({safeData.length})</summary>
        <div className="nexa-table-wrapper">
          <table className="nexa-table">
            <thead>
              <tr>
                <th>Label</th>
                {series.map((item) => (
                  <th key={item.key}>{item.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {safeData.map((item, index) => (
                <tr key={`${item.label}-${index}`}>
                  <td>{item.label}</td>
                  {series.map((itemSeries) => (
                    <td key={itemSeries.key}>
                      {typeof item[itemSeries.key] === "number"
                        ? formatNumber(Number(item[itemSeries.key]))
                        : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <div className="nexa-artifact-actions">
        <button
          type="button"
          className="nexa-small-btn"
          onClick={() =>
            void downloadArtifact({
              name: "data-grafik",
              title: spec.title,
              format: "csv",
              rows: csvRows,
            })
          }
        >
          <Download size={14} />
          Ekspor CSV
        </button>
      </div>
    </section>
  );
}

/* ==================================================
   LIVE PREVIEW
================================================== */

function Preview({
  html,
}: {
  html: string;
}) {
  const [run, setRun] = useState(false);

  const [tab, setTab] = useState<
    "preview" | "code"
  >("preview");

  const srcDoc = useMemo(() => {
    const policy = [
      "default-src 'none'",
      "script-src 'unsafe-inline'",
      "style-src 'unsafe-inline'",
      "img-src data: blob:",
      "font-src data:",
      "connect-src 'none'",
      "form-action 'none'",
      "base-uri 'none'",
      "frame-src 'none'",
      "object-src 'none'",
      "media-src 'none'",
    ].join("; ");

    return (
      "<!doctype html>" +
      '<html lang="id">' +
      "<head>" +
      '<meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      `<meta http-equiv="Content-Security-Policy" content="${policy}">` +
      "</head>" +
      "<body>" +
      html +
      "</body>" +
      "</html>"
    );
  }, [html]);

  return (
    <section className="nexa-artifact nexa-preview-card">

      <div className="nexa-artifact-head">

        <strong>
          <Code2 size={15} />
          Live Preview
        </strong>

        <CopyButton
          value={html}
          label="Salin kode"
        />

      </div>

      <div className="nexa-tabs">

        <button
          type="button"
          data-active={tab === "preview"}
          onClick={() => setTab("preview")}
        >
          <Eye size={14} />
          Preview
        </button>

        <button
          type="button"
          data-active={tab === "code"}
          onClick={() => setTab("code")}
        >
          <Code2 size={14} />
          Source
        </button>

      </div>

      {tab === "code" ? (

        <pre className="nexa-code">
          <code>{html}</code>
        </pre>

      ) : run ? (

        <div className="nexa-preview-container">

          <iframe
            title="Preview kode Nexa"
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            srcDoc={srcDoc}
            className="nexa-preview-frame"
          />

          <button
            type="button"
            className="nexa-small-btn"
            onClick={() => setRun(false)}
          >
            <RefreshCw size={14} />
            Hentikan preview
          </button>

        </div>

      ) : (

        <div className="nexa-preview-empty">

          <Code2 size={30} />

          <p>
            Periksa source terlebih dahulu sebelum
            menjalankan kode dalam iframe terisolasi.
          </p>

          <button
            type="button"
            className="nexa-primary"
            onClick={() => setRun(true)}
          >
            <Play size={14} />
            Jalankan preview
          </button>

        </div>

      )}

    </section>
  );
}

/* ==================================================
   FILE DOWNLOAD CARD
================================================== */

function FileCard({
  spec,
}: {
  spec: FileSpec;
}) {
  const [status, setStatus] = useState("");

  const [busy, setBusy] = useState(false);

  async function handleDownload() {
    setBusy(true);
    setStatus("");

    try {
      await downloadArtifact(spec);

      setStatus(
        "File berhasil disiapkan untuk diunduh."
      );
    } catch {
      setStatus(
        "Gagal membuat file. Silakan coba lagi."
      );
    } finally {
      setBusy(false);
    }
  }

  const rowCount = Array.isArray(spec.rows)
    ? spec.rows.length
    : null;

  const textLength =
    typeof spec.text === "string"
      ? spec.text.length
      : 0;

  return (
    <section className="nexa-artifact nexa-file-card">

      <div className="nexa-artifact-head">

        <strong>
          <FileText size={19} />
          {spec.name}.{spec.format}
        </strong>

      </div>

      <p>{spec.title}</p>

      <div className="nexa-muted">
        {rowCount !== null
          ? `${rowCount} baris`
          : `${textLength} karakter`}
        {" · "}
        Dibuat di browser
      </div>

      <button
        type="button"
        className="nexa-primary"
        disabled={busy}
        onClick={() => void handleDownload()}
      >
        <Download size={15} />

        {busy
          ? "Menyiapkan..."
          : "Unduh file"}
      </button>

      {status && (
        <small
          role="status"
          className="nexa-file-status"
        >
          {status}
        </small>
      )}

    </section>
  );
}

/* ==================================================
   SMART ACTION LINKS
================================================== */

function ActionList({
  ids,
}: {
  ids: string[];
}) {
  const basePath =
    process.env.NEXT_PUBLIC_NEXA_BASE_PATH || "";

  const items = ids.filter((id) => {
    return (
      Object.prototype.hasOwnProperty.call(
        ACTIONS,
        id
      ) &&
      typeof ACTIONS[id as keyof typeof ACTIONS]
        .href === "string"
    );
  });

  if (!items.length) return null;

  return (
    <div className="nexa-action-list">

      {items.map((id) => {
        const action =
          ACTIONS[id as keyof typeof ACTIONS];

        const href = action.href;

        if (
          !href.startsWith("/") ||
          href.startsWith("//")
        ) {
          return null;
        }

        return (
          <a
            key={id}
            href={basePath + href}
          >
            <span>{action.title}</span>
            <ArrowUpRight size={15} />
          </a>
        );
      })}

    </div>
  );
}

/* ==================================================
   MAIN ARTIFACT RENDERER
================================================== */

export default function NexaArtifacts({
  answer,
  complete,
}: {
  answer: string;
  complete: boolean;
}) {

  /* =========================================
     EMPTY ANSWER
  ========================================= */

  if (!answer) {
    return null;
  }

  /* =========================================
     STREAMING MARKDOWN
  ========================================= */

  // Selama streaming, tampilkan Markdown biasa.
  // Jangan memproses artifact setengah jadi.

  if (!complete) {
    return (
      <Markdown content={answer} />
    );
  }

  /* =========================================
     COMPLETED ARTIFACTS
  ========================================= */

  const blocks = splitBlocks(answer);

  return (
    <div className="nexa-response-renderer">

      {blocks.map((block, index) => {

        switch (block.type) {

          /* CHART */

          case "chart":
            return (
              <SmartChart
                key={`chart-${index}`}
                spec={block.content}
              />
            );

          /* LIVE PREVIEW */

          case "preview":
            return (
              <Preview
                key={`preview-${index}`}
                html={block.content}
              />
            );

          /* GENERATED FILE */

          case "file":
            return (
              <FileCard
                key={`file-${index}`}
                spec={block.content}
              />
            );

          /* PORTFOLIO ACTIONS */

          case "action":
            return (
              <ActionList
                key={`action-${index}`}
                ids={block.content}
              />
            );

          /* NORMAL MARKDOWN */

          default:
            return (
              <Markdown
                key={`markdown-${index}`}
                content={block.content}
              />
            );
        }
      })}

    </div>
  );
}
