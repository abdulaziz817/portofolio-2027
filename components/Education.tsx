
'use client'

interface Education {
  period: string
  degree: string
  institution: string
  description: string
}

const EDUCATIONS: Education[] = [
  {
    period: '2026 — Sekarang',
    degree: 'S1 Sistem Informasi',
    institution: 'Universitas Terbuka — UT Daerah Bandung',
    description:
      'Mahasiswa Fakultas Sains dan Teknologi, Program Studi Sistem Informasi. Menempuh pendidikan jenjang Strata Satu dengan fokus pada bidang teknologi informasi, sistem informasi, serta pengembangan dan pengelolaan sistem berbasis teknologi.',
  },
{
  period: '2022 — 2025',
  degree: 'Rekayasa Perangkat Lunak (RPL)',
  institution: 'SMK MadinatulQuran — Jonggol, Bogor',
  description:
    'Menempuh pendidikan kejuruan dengan fokus pada Rekayasa Perangkat Lunak (RPL). Mempelajari perancangan, pembuatan, dan pengembangan website serta aplikasi berbasis web, mulai dari penyusunan struktur halaman, desain antarmuka, pemrograman, hingga pengelolaan database.',
},

  {
    period: '2019 — 2022',
    degree: 'SMP Hamalatul Qur’an',
    institution: 'Pondok Pesantren Hamalatul Quran, Karawang',
    description:
      'Menempuh pendidikan tingkat menengah pertama di lingkungan pondok pesantren di bawah naungan Yayasan Islamic Center Hamalatul Quran, Telagasari, Karawang.',
  },
]

function EducationItem({
  edu,
  index,
}: {
  edu: Education
  index: number
}) {
  return (
    <div
      className="reveal"
      style={{
        position: 'relative',
        paddingRight: '2rem',
        textAlign: 'right',
        marginBottom:
          index < EDUCATIONS.length - 1 ? '3.5rem' : 0,
        transitionDelay: `${index * 0.1}s`,
      }}
    >
      {/* Titik Timeline */}
      <div
        style={{
          position: 'absolute',
          right: -5,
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
          {edu.period}
        </span>
      </div>

      {/* Jurusan */}
      <h3
        className="font-display font-bold"
        style={{
          fontSize: '1.2rem',
          letterSpacing: '-0.01em',
          marginBottom: '0.3rem',
          color: 'var(--text-primary)',
        }}
      >
        {edu.degree}
      </h3>

      {/* Institusi */}
      <div
        style={{
          fontSize: '0.85rem',
          color: '#444444',
          marginBottom: '0.75rem',
          fontFamily: 'var(--font-mono)',
        }}
      >
        {edu.institution}
      </div>

      {/* Deskripsi */}
      <p
        style={{
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.75,
          margin: 0,
        }}
      >
        {edu.description}
      </p>
    </div>
  )
}


export default function Education() {
  return (
    <section
      id="education"
      style={{
        position: 'relative',
        maxWidth: 1200,
        width: '100%',
        margin: '0 auto',
      }}
    >
      {/* HEADER - POSISI KANAN */}
      <div
        style={{
          maxWidth: 800,
          width: '100%',
          marginLeft: 'auto',
          paddingRight: '1rem',
          textAlign: 'left',
        }}
      >
        <p className="section-label reveal">
          Pendidikan
        </p>

        <h2
          className="font-display font-bold text-gradient-dim reveal"
          style={{
            fontSize: 'clamp(2rem, 4vw, 3rem)',
            letterSpacing: '-0.02em',
            marginBottom: '4rem',
            lineHeight: 1.1,
            textAlign: 'left',
          }}
        >
          Latar Belakang Pendidikan.
        </h2>
      </div>

      {/* TIMELINE - TETAP DI KANAN */}
      <div
        style={{
          position: 'relative',
          maxWidth: 800,
          width: '100%',
          marginLeft: 'auto',
          paddingRight: '1rem',
          textAlign: 'right',
        }}
      >
        {/* Garis Timeline */}
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 1,
            background:
              'linear-gradient(to bottom, #111111 0%, rgba(0,0,0,0.08) 80%, transparent 100%)',
          }}
        />

        {EDUCATIONS.map((edu, i) => (
          <EducationItem
            key={`${edu.institution}-${edu.period}`}
            edu={edu}
            index={i}
          />
        ))}
      </div>
    </section>
  )
}

