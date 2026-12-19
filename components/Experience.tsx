
// CREATED BY ALGHIFF
'use client'

import Education from './Education'

interface Experience {
  period: string
  role: string
  company: string
  description: string
  skills: string[]
}

const EXPERIENCES: Experience[] = [
 {
  period: 'Juli 2026 — Sekarang',
  role: 'Pemagangan Operator Produksi',
  company: 'PT TVS Motor Company Indonesia',
  description:
    'Terlibat dalam kegiatan operasional produksi pada bagian packing komponen cover frame body motor TVS. Bertanggung jawab membantu proses unmasking atau pelepasan masking pada komponen body motor setelah proses pengecatan, serta melakukan pengemasan produk (packing) sesuai prosedur yang ditetapkan. Menjaga kondisi, kebersihan, dan kerapian komponen agar tetap sesuai dengan standar sebelum melanjutkan ke proses berikutnya.',
  skills: [
    'Unmasking Cover Frame',
    'Packing Body Motor',
    'Penanganan Komponen',
    'Pemeriksaan Kondisi Produk',
    'Standar Operasional Produksi',
    'Ketelitian Kerja',
    'Kerja Tim',
  ],
},
  {
    period: '2017 — Sekarang',
    role: 'Founder & Pemimpin Kreatif Digital',
    company: 'Layanan Nusantara',
    description:
      'Mendirikan dan mengembangkan tim freelance yang bergerak di bidang desain grafis, fotografi, dan layanan digital. Mengelola proyek untuk UMKM dan bisnis lokal, mulai dari pembuatan materi visual, pengembangan website, hingga kebutuhan branding dan promosi digital.',
    skills: [
      'VS Code',
      'GitHub',
      'Figma',
      'Adobe Photoshop',
      'Adobe Illustrator',
      'Adobe Lightroom',
    ],
  },
  {
    period: 'Oktober 2025 — November 2025',
    role: 'Program Pemagangan Komunikasi Pemasaran',
    company: 'PT Es Mamang Kreasi Cemerlang',
    description:
      'Terlibat dalam kegiatan komunikasi pemasaran melalui pembuatan konten promosi dan pengelolaan materi visual. Mendukung kebutuhan branding serta penyampaian informasi produk melalui media pemasaran digital.',
    skills: [
      'Canva',
      'CapCut',
      'Microsoft Excel',
      'Pembuatan Konten',
    ],
  },
  {
    period: '2025',
    role: 'Peserta Pelatihan Berbasis Proyek — Konten Visual',
    company: 'BBPVP Bekasi (Kemnaker RI)',
    description:
      'Mengikuti pelatihan berbasis proyek di bidang pembuatan konten visual untuk media sosial. Mengembangkan keterampilan melalui praktik desain grafis, penyuntingan video, dan pengelolaan materi visual untuk kebutuhan industri kreatif.',
    skills: [
      'Canva',
      'CapCut',
      'Desain Konten',
    ],
  },
  {
    period: '2024 — 2025',
    role: 'Program Pemagangan Digital — Web Development',
    company: 'GEMA Foundation',
    description:
      'Mengikuti program magang berbasis proyek dengan fokus pada pengembangan website. Terlibat dalam pembuatan tampilan web, integrasi konten, serta pengerjaan proyek digital. Selain itu, mengembangkan keterampilan dalam desain visual, pengolahan data dasar, dan technopreneurship.',
    skills: [
      'HTML',
      'CSS',
      'JavaScript',
      'PHP',
      'Laravel',
      'SQL',
      'Canva',
      'Excel',
      'SketchUp',
    ],
  },
]

// ==========================================
// EXPERIENCE TIMELINE ITEM
// ==========================================

function TimelineItem({
  exp,
  index,
}: {
  exp: Experience
  index: number
}) {
  return (
    <div
      className="reveal"
      style={{
        position: 'relative',
        paddingLeft: '2rem',
        marginBottom:
          index < EXPERIENCES.length - 1 ? '3.5rem' : 0,
        transitionDelay: `${index * 0.1}s`,
      }}
    >
      {/* Titik Timeline */}
      <div
        style={{
          position: 'absolute',
          left: -5,
          top: '0.25rem',
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: '#ffffff',
          border: '2px solid #111111',
          boxShadow: '0 0 8px rgba(0,0,0,0.15)',
          zIndex: 1,
        }}
      />

      {/* Periode */}
      <div
        className="font-mono"
        style={{
          fontSize: '0.68rem',
          color: 'var(--text-muted)',
          marginBottom: '0.6rem',
          letterSpacing: '0.04em',
        }}
      >
        <span style={{ color: '#111111', fontWeight: 500 }}>
          {exp.period}
        </span>
      </div>

      {/* Posisi */}
      <h3
        className="font-display font-bold"
        style={{
          fontSize: '1.2rem',
          letterSpacing: '-0.01em',
          marginBottom: '0.3rem',
          color: 'var(--text-primary)',
        }}
      >
        {exp.role}
      </h3>

      {/* Perusahaan */}
      <div
        style={{
          fontSize: '0.85rem',
          color: '#444444',
          marginBottom: '0.75rem',
          fontFamily: 'var(--font-mono)',
        }}
      >
        {exp.company}
      </div>

      {/* Deskripsi */}
      <p
        style={{
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.75,
          marginBottom: '1rem',
        }}
      >
        {exp.description}
      </p>

      {/* Keahlian */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        {exp.skills.map((skill) => (
          <span
            key={skill}
            className="font-mono"
            style={{
              fontSize: '0.62rem',
              padding: '0.35rem 0.65rem',
              color: '#333333',
              background: 'rgba(0,0,0,0.04)',
              border: '1px solid rgba(0,0,0,0.10)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            {skill}
          </span>
        ))}
      </div>
    </div>
  )
}

// ==========================================
// MAIN TIMELINE
// ==========================================

export default function Timeline() {
  return (
    <section
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '7rem 3rem',
      }}
    >
      {/* ==================================
          PENDIDIKAN - POSISI KANAN
      ================================== */}

      <Education />

      {/* ==================================
          PENGALAMAN - POSISI KIRI
      ================================== */}

      <div
        id="experience"
        style={{
          marginTop: '8rem',
        }}
      >
        {/* Label */}
        <p className="section-label reveal">
          Pengalaman
        </p>

        {/* Judul */}
        <h2
          className="font-display font-bold text-gradient-dim reveal"
          style={{
            fontSize: 'clamp(2rem, 4vw, 3rem)',
            letterSpacing: '-0.02em',
            marginBottom: '4rem',
            lineHeight: 1.1,
          }}
        >
          Perjalanan Karier.
        </h2>

        {/* Timeline Wrapper */}
        <div
          style={{
            position: 'relative',
            paddingLeft: '1rem',
            maxWidth: 800,
          }}
        >
          {/* Garis Timeline Kiri */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 1,
              background:
                'linear-gradient(to bottom, #111111 0%, rgba(0,0,0,0.08) 80%, transparent 100%)',
            }}
          />

          {/* Data Pengalaman */}
          {EXPERIENCES.map((exp, i) => (
            <TimelineItem
              key={`${exp.company}-${exp.role}`}
              exp={exp}
              index={i}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
