
"use client";

import { useState } from "react";

import ReactMarkdown from "react-markdown";

import {
  Download,
  Code2,
  Play,
  ArrowUpRight,
  Copy,
  Check,
  FileText,
  Eye,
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
   CHART COLORS
================================================== */

const COLORS = [
  "#8565d7",
  "#3d8d91",
  "#e9a34d",
  "#c76587",
  "#6495db",
  "#729659",
];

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
        components={{

          a: ({
            href,
            children,
          }) =>

            href &&
            /^https?:\/\//i.test(href)

              ? (

                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >

                    {children}

                  </a>

                )

              : (

                  <span>
                    {children}
                  </span>

                ),

          // Jangan memuat gambar eksternal
          // langsung dari hasil Markdown AI.

          img: () => null,

        }}
      >

        {content}

      </ReactMarkdown>

    </div>

  );

}

/* ==================================================
   NEXA SMART CHART
================================================== */

function SmartChart({
  spec,
}: {
  spec: ChartSpec;
}) {

  const [type, setType] =
    useState(spec.type);

  /* PIE CHART VALIDATION */

  const pieAllowed =

    spec.data.every(
      (d) => d.value >= 0
    ) &&

    spec.data.some(
      (d) => d.value > 0
    ) &&

    Number.isFinite(

      spec.data.reduce(

        (sum, d) =>
          sum + d.value,

        0

      )

    );

  return (

    <div className="nexa-artifact">

      {/* CHART HEADER */}

      <div className="nexa-artifact-head">

        <strong>
          {spec.title}
        </strong>

        <select
          aria-label="Jenis grafik"
          value={type}
          onChange={(e) =>
            setType(
              e.target.value as ChartSpec["type"]
            )
          }
        >

          <option value="bar">
            Batang
          </option>

          <option value="line">
            Garis
          </option>

          {pieAllowed && (

            <option value="pie">
              Pie
            </option>

          )}

        </select>

      </div>

      {/* CHART UNIT */}

      {spec.unit && (

        <div className="nexa-muted">
          {spec.unit}
        </div>

      )}

      {/* CHART CONTAINER */}

      <div className="nexa-chart">

        <ResponsiveContainer
          width="100%"
          height="100%"
        >

          {type === "pie" ? (

            /* =================================
               PIE CHART
            ================================== */

            <PieChart>

              <Pie
                data={spec.data}
                dataKey="value"
                nameKey="label"
                outerRadius="75%"
                innerRadius="40%"
                label
              >

                {spec.data.map((d, i) => (

                  <Cell
                    key={i}
                    fill={
                      COLORS[i % COLORS.length]
                    }
                  />

                ))}

              </Pie>

              <Tooltip />

            </PieChart>

          ) : type === "line" ? (

            /* =================================
               LINE CHART
            ================================== */

            <LineChart
              data={spec.data}
              margin={{

                top: 12,

                right: 12,

                left: -18,

                bottom: 8,

              }}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#8884"
              />

              <XAxis
                dataKey="label"
                tick={{
                  fontSize: 10,
                }}
              />

              <YAxis
                tick={{
                  fontSize: 10,
                }}
              />

              <Tooltip />

              <Line
                type="monotone"
                dataKey="value"
                stroke={COLORS[0]}
                strokeWidth={3}
                dot
              />

            </LineChart>

          ) : (

            /* =================================
               BAR CHART
            ================================== */

            <BarChart
              data={spec.data}
              margin={{

                top: 12,

                right: 12,

                left: -18,

                bottom: 8,

              }}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#8884"
              />

              <XAxis
                dataKey="label"
                tick={{
                  fontSize: 10,
                }}
              />

              <YAxis
                tick={{
                  fontSize: 10,
                }}
              />

              <Tooltip />

              <Bar
                dataKey="value"
                fill={COLORS[0]}
                radius={[4, 4, 0, 0]}
              />

            </BarChart>

          )}

        </ResponsiveContainer>

      </div>

      {/* SHOW RAW CHART DATA */}

      <details>

        <summary>

          Data grafik ({spec.data.length})

        </summary>

        <table>

          <thead>

            <tr>

              <th>Label</th>

              <th>Nilai</th>

            </tr>

          </thead>

          <tbody>

            {spec.data.map((d, i) => (

              <tr key={i}>

                <td>
                  {d.label}
                </td>

                <td>

                  {d.value.toLocaleString(
                    "id-ID"
                  )}

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </details>

      {/* EXPORT CHART DATA */}

      <button
        type="button"
        className="nexa-small-btn"
        onClick={() =>

          void downloadArtifact({

            name: "data-grafik",

            title: spec.title,

            format: "csv",

            rows: [

              ["Label", "Nilai"],

              ...spec.data.map(
                (d) => [
                  d.label,
                  d.value,
                ]
              ),

            ],

          })

        }
      >

        <Download size={14} />

        CSV

      </button>

    </div>

  );

}

/* ==================================================
   NEXA LIVE PREVIEW
================================================== */

function Preview({
  html,
}: {
  html: string;
}) {

  const [run, setRun] =
    useState(false);

  const [tab, setTab] =
    useState<"preview" | "code">(
      "preview"
    );

  const [copied, setCopied] =
    useState(false);

  /* =========================================
     SANDBOX AND CONTENT SECURITY POLICY
  ========================================= */

  // Preview dipisahkan dari origin aplikasi
  // utama menggunakan sandbox iframe.
  //
  // CSP membatasi resource dan koneksi keluar.
  // Jangan memasukkan data rahasia ke preview.

  const srcDoc =

    '<!doctype html>' +

    '<meta charset="utf-8">' +

    '<meta http-equiv="Content-Security-Policy" ' +

    'content="' +

    "default-src 'none'; " +

    "script-src 'unsafe-inline'; " +

    "style-src 'unsafe-inline'; " +

    "img-src data: blob:; " +

    "font-src data:; " +

    "connect-src 'none'; " +

    "form-action 'none'; " +

    "base-uri 'none'; " +

    "frame-src 'none'; " +

    "object-src 'none'; " +

    "media-src 'none';" +

    '">' +

    '<meta name="viewport" content="width=device-width,initial-scale=1">' +

    html;

  /* =========================================
     COPY SOURCE CODE
  ========================================= */

  async function copyCode() {

    try {

      await navigator.clipboard.writeText(
        html
      );

      setCopied(true);

      setTimeout(() => {

        setCopied(false);

      }, 1500);

    } catch {

      setCopied(false);

    }

  }

  return (

    <div className="nexa-artifact">

      {/* PREVIEW HEADER */}

      <div className="nexa-artifact-head">

        <strong>

          <Code2 size={15} />

          Live Preview

        </strong>

        <button
          type="button"
          className="nexa-small-btn"
          onClick={() =>
            void copyCode()
          }
        >

          {copied ? (

            <Check size={14} />

          ) : (

            <Copy size={14} />

          )}

          {copied
            ? "Tersalin"
            : "Kode"}

        </button>

      </div>

      {/* PREVIEW MODE TABS */}

      <div className="nexa-tabs">

        <button
          type="button"
          data-active={tab === "preview"}
          onClick={() =>
            setTab("preview")
          }
        >

          <Eye size={14} />

          Preview

        </button>

        <button
          type="button"
          data-active={tab === "code"}
          onClick={() =>
            setTab("code")
          }
        >

          <Code2 size={14} />

          Source

        </button>

      </div>

      {/* SOURCE CODE */}

      {tab === "code" ? (

        <pre className="nexa-code">

          {html}

        </pre>

      ) : run ? (

        <>

          {/* SANDBOXED APPLICATION */}

          <iframe
            title="Preview kode Nexa"
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            srcDoc={srcDoc}
            className="nexa-preview-frame"
          />

          {/* STOP PREVIEW */}

          <button
            type="button"
            className="nexa-small-btn"
            onClick={() =>
              setRun(false)
            }
          >

            Hentikan preview

          </button>

        </>

      ) : (

        /* BEFORE RUNNING PREVIEW */

        <div className="nexa-preview-empty">

          <Code2 size={30} />

          <p>

            Jalankan kode AI dalam iframe
            terisolasi. Periksa source
            terlebih dahulu.

          </p>

          <button
            type="button"
            className="nexa-primary"
            onClick={() =>
              setRun(true)
            }
          >

            <Play size={14} />

            Jalankan preview

          </button>

        </div>

      )}

    </div>

  );

}

/* ==================================================
   NEXA FILE DOWNLOAD CARD
================================================== */

function FileCard({
  spec,
}: {
  spec: FileSpec;
}) {

  const [status, setStatus] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  /* =========================================
     DOWNLOAD GENERATED FILE
  ========================================= */

  async function handleDownload() {

    setBusy(true);

    setStatus("");

    try {

      await downloadArtifact(spec);

      setStatus(
        "File disiapkan untuk diunduh."
      );

    } catch {

      setStatus(
        "Gagal membuat file. Coba lagi."
      );

    } finally {

      setBusy(false);

    }

  }

  return (

    <div className="nexa-artifact nexa-file-card">

      {/* FILE NAME */}

      <div className="nexa-artifact-head">

        <strong>

          <FileText size={19} />

          {spec.name}.{spec.format}

        </strong>

      </div>

      {/* FILE DESCRIPTION */}

      <p>
        {spec.title}
      </p>

      {/* FILE INFORMATION */}

      <div className="nexa-muted">

        {spec.rows

          ? spec.rows.length +
            " baris"

          : (
              spec.text?.length || 0
            ) +
            " karakter"}

        {" · Dibuat di browser"}

      </div>

      {/* DOWNLOAD BUTTON */}

      <button
        type="button"
        className="nexa-primary"
        disabled={busy}
        onClick={() =>
          void handleDownload()
        }
      >

        <Download size={15} />

        {busy

          ? "Menyiapkan..."

          : "Unduh file"}

      </button>

      {/* DOWNLOAD STATUS */}

      {status && (

        <small role="status">

          {status}

        </small>

      )}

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
     STREAMING MARKDOWN
  ========================================= */

  // Saat AI masih menghasilkan jawaban,
  // tampilkan Markdown biasa.
  //
  // Artifact baru dirender setelah
  // jawaban selesai sepenuhnya.

  if (!complete) {

    return (

      <Markdown
        content={answer}
      />

    );

  }

  /* =========================================
     RENDER COMPLETED ARTIFACTS
  ========================================= */

  return (

    <>

      {splitBlocks(answer).map(
        (block, i) => {

          switch (block.type) {

            /* CHART */

            case "chart":

              return (

                <SmartChart

                  key={i}

                  spec={block.content}

                />

              );

            /* LIVE PREVIEW */

            case "preview":

              return (

                <Preview

                  key={i}

                  html={block.content}

                />

              );

            /* FILE DOWNLOAD */

            case "file":

              return (

                <FileCard

                  key={i}

                  spec={block.content}

                />

              );

            /* SMART PORTFOLIO */

            case "action":

              return (

                <div
                  key={i}
                  className="nexa-action-list"
                >

                  {block.content.map((id) => (

                    <a
                      key={id}
                      href={

                        (
                          process.env
                            .NEXT_PUBLIC_NEXA_BASE_PATH ||
                          ""
                        ) +

                        ACTIONS[id].href

                      }
                    >

                      <span>

                        {ACTIONS[id].title}

                      </span>

                      <ArrowUpRight size={15} />

                    </a>

                  ))}

                </div>

              );

            /* STANDARD MARKDOWN */

            default:

              return (

                <Markdown

                  key={i}

                  content={block.content}

                />

              );

          }

        }
      )}

    </>

  );

}
