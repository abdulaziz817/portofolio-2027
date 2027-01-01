
'use client'

import {
  FaPython,
  FaJava,
  FaGitAlt,
  FaLaravel,
  FaMicrosoft,
} from 'react-icons/fa'

import {
  SiC,
  SiTypescript,
  SiCoreldraw,
  SiCanva,
  SiOpenai,
} from 'react-icons/si'

// ── Adobe SVG Icon ──────────────────────────
function AdobeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="currentColor"
      aria-label="Adobe"
    >
      <path d="M15.5 3H24v18L15.5 3ZM8.5 3H0v18L8.5 3ZM12 10.5 17 21h-3.2l-1.8-3.9L10.2 21H7l5-10.5Z" />
    </svg>
  )
}

// ── Daftar teknologi dan tools ──────────────
const TECHS = [
  { icon: <FaPython />, name: 'Python' },
  { icon: <FaJava />, name: 'Java' },
  { icon: <SiC />, name: 'C' },
  { icon: <SiTypescript />, name: 'TypeScript' },
  { icon: <FaGitAlt />, name: 'Git' },
  { icon: <FaLaravel />, name: 'Laravel' },
  { icon: <SiCoreldraw />, name: 'CorelDRAW' },
  { icon: <SiCanva />, name: 'Canva' },
  { icon: <AdobeIcon />, name: 'Adobe' },
  { icon: <FaMicrosoft />, name: 'Microsoft Office' },
  { icon: <SiOpenai />, name: 'ChatGPT' },
]

// ── Tech Item ───────────────────────────────
function TechItem({ tech }: { tech: typeof TECHS[number] }) {
  return (
    <div
      className="tech-item"
      style={{
        minHeight: 125,
        padding: '1.5rem 0.75rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.9rem',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        textAlign: 'center',
        transition: 'transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
        cursor: 'default',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget
        el.style.transform = 'translateY(-4px)'
        el.style.borderColor = 'rgba(0,0,0,0.3)'
        el.style.boxShadow = '0 8px 24px rgba(0,0,0,0.06)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget
        el.style.transform = 'translateY(0)'
        el.style.borderColor = 'var(--border)'
        el.style.boxShadow = 'none'
      }}
    >
      <span
        style={{
          fontSize: '2rem',
          color: 'var(--text-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {tech.icon}
      </span>

      <span
        className="font-mono"
        style={{
          fontSize: '0.72rem',
          color: 'var(--text-secondary)',
          letterSpacing: '0.02em',
          textAlign: 'center',
        }}
      >
        {tech.name}
      </span>
    </div>
  )
}

// ── Main Component ──────────────────────────
export default function TechStack() {
  return (
    <section
      id="skills"
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '7rem 3rem',
      }}
    >
      <p className="section-label reveal">
        Keahlian
      </p>

      <h2
        className="font-display font-bold text-gradient-dim reveal"
        style={{
          fontSize: 'clamp(2rem, 4vw, 3rem)',
          letterSpacing: '-0.02em',
          marginBottom: '1.5rem',
          lineHeight: 1.1,
        }}
      >
        Teknologi & Tools.
        <br />
        Yang Saya Gunakan.
      </h2>

      <p
        className="reveal"
        style={{
          fontSize: '0.9rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.8,
          maxWidth: 600,
          marginBottom: '3rem',
        }}
      >
        Berbagai teknologi dan perangkat yang saya gunakan
        dalam pemrograman, pengembangan web, desain grafis,
        produktivitas, serta eksplorasi teknologi kecerdasan buatan.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
          gap: '1rem',
        }}
      >
        {TECHS.map(tech => (
          <TechItem
            key={tech.name}
            tech={tech}
          />
        ))}
      </div>
    </section>
  )
}
