
'use client'

import { useState, type FormEvent } from 'react'
import { MdEmail } from 'react-icons/md'
import { FaWhatsapp, FaInstagram } from 'react-icons/fa'

// ==========================================
// INFORMASI KONTAK
// ==========================================

const WHATSAPP_NUMBER = '6287860592111'
const EMAIL_ADDRESS = 'hello@abdulaziz.my'

const EMAIL_SUBJECT = 'Diskusi & Peluang Kerja Sama'

const EMAIL_BODY = `Halo Abdul Aziz!

Saya baru saja mengunjungi portfolio kamu di abdulaziz.my. Ada beberapa hal menarik yang ingin saya diskusikan terkait karya dan peluang kerja sama.

Saya tertarik untuk mengenal lebih jauh tentang pekerjaan yang kamu lakukan dan membicarakan kemungkinan berkolaborasi.

Kalau kamu berkenan, saya senang sekali jika kita bisa ngobrol lebih lanjut.

Terima kasih atas waktunya!

Salam,

[Nama Pengirim]`

// ==========================================
// LINK KONTAK
// ==========================================

const CONTACT_LINKS = [
  {
    icon: <FaWhatsapp />,
    label: 'WhatsApp',
    href: `https://wa.me/${WHATSAPP_NUMBER}`,
  },
  {
    icon: <FaInstagram />,
    label: '@zizzzdul_',
    href: 'https://www.instagram.com/zizzzdul_/',
  },
  {
    icon: <MdEmail />,
    label: EMAIL_ADDRESS,
    href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      EMAIL_ADDRESS
    )}&su=${encodeURIComponent(
      EMAIL_SUBJECT
    )}&body=${encodeURIComponent(
      EMAIL_BODY
    )}`,
  },
]

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    message: '',
  })

  const [error, setError] = useState('')

  // ==========================================
  // KIRIM PESAN WHATSAPP
  // ==========================================

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const name = form.name.trim()
    const message = form.message.trim()

    if (!name) {
      setError('Silakan masukkan nama kamu.')
      return
    }

    if (message.length < 10) {
      setError('Pesan minimal harus 10 karakter.')
      return
    }

    const whatsappMessage = `
Halo Abdul Aziz!

Saya menghubungi kamu melalui website abdulaziz.my.

Nama: ${name}

Pesan:
${message}

Terima kasih!
    `.trim()

    const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      whatsappMessage
    )}`

    window.open(
      whatsappURL,
      '_blank',
      'noopener,noreferrer'
    )

    setError('')
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section
      id="contact"
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '7rem 3rem',
      }}
    >

      {/* HEADER */}

      <p className="section-label reveal">
        Kontak
      </p>

      <h2
        className="font-display font-bold text-gradient-dim reveal"
        style={{
          fontSize: 'clamp(2rem, 4vw, 3rem)',
          letterSpacing: '-0.02em',
          marginBottom: '4rem',
          lineHeight: 1.1,
        }}
      >
        Mari Terhubung.
      </h2>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '5rem',
          alignItems: 'start',
        }}
      >

        {/* ================================= */}
        {/* INFORMASI KONTAK */}
        {/* ================================= */}

        <div>

          <p
            className="reveal"
            style={{
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.8,
              marginBottom: '2rem',
              maxWidth: 450,
            }}
          >
            Terbuka untuk berdiskusi, bertukar ide,
            dan menjajaki berbagai peluang kerja sama.
            Jangan ragu untuk menghubungi saya.
          </p>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >

            {CONTACT_LINKS.map((link, i) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal"
                aria-label={`Hubungi melalui ${link.label}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.75rem',
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  transitionDelay: `${i * 0.05}s`,
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = '#000000'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color =
                    'var(--text-secondary)'
                }}
              >

                <span
                  style={{
                    width: 36,
                    height: 36,
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1rem',
                    flexShrink: 0,
                    color: 'var(--text-primary)',
                  }}
                >
                  {link.icon}
                </span>

                {link.label}

              </a>
            ))}

          </div>
        </div>

        {/* ================================= */}
        {/* FORMULIR PESAN */}
        {/* ================================= */}

        <div
          className="glass-card reveal"
          style={{
            padding: '2rem',
          }}
        >

          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >

            {/* INPUT NAMA */}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >

              <label
                htmlFor="contact-name"
                className="font-mono uppercase tracking-widest"
                style={{
                  fontSize: '0.65rem',
                  color: 'var(--text-muted)',
                }}
              >
                Nama
              </label>

              <input
                id="contact-name"
                type="text"
                required
                maxLength={100}
                placeholder="Masukkan nama lengkap"
                value={form.name}
                onChange={e => {
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                  setError('')
                }}
                className="form-input"
                autoComplete="name"
              />

            </div>

            {/* INPUT PESAN */}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >

                <label
                  htmlFor="contact-message"
                  className="font-mono uppercase tracking-widest"
                  style={{
                    fontSize: '0.65rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  Pesan
                </label>

                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.6rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  {form.message.length}/2000
                </span>

              </div>

              <textarea
                id="contact-message"
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                placeholder="Tuliskan pesan atau kebutuhan Anda..."
                value={form.message}
                onChange={e => {
                  setForm({
                    ...form,
                    message: e.target.value,
                  })
                  setError('')
                }}
                className="form-textarea"
              />

            </div>

            {/* PESAN ERROR */}

            {error && (
              <p
                role="alert"
                style={{
                  fontSize: '0.8rem',
                  color: '#b91c1c',
                  lineHeight: 1.6,
                }}
              >
                {error}
              </p>
            )}

            {/* TOMBOL KIRIM */}

            <button
              type="submit"
              disabled={
                !form.name.trim() ||
                form.message.trim().length < 10
              }
              style={{
                alignSelf: 'flex-start',
                padding: '1rem 2.5rem',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: '#ffffff',
                background: 'linear-gradient(135deg, #111111, #444444)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                transition: 'transform 0.3s ease, box-shadow 0.3s ease, opacity 0.2s ease',
                cursor: 'pointer',
                opacity:
                  !form.name.trim() ||
                  form.message.trim().length < 10
                    ? 0.5
                    : 1,
              }}
              onMouseEnter={e => {
                if (
                  form.name.trim() &&
                  form.message.trim().length >= 10
                ) {
                  e.currentTarget.style.transform =
                    'translateY(-2px)'

                  e.currentTarget.style.boxShadow =
                    '0 8px 24px rgba(0,0,0,0.15)'
                }
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              Kirim Pesan →
            </button>

            <p
              style={{
                fontSize: '0.7rem',
                color: 'var(--text-muted)',
                lineHeight: 1.7,
              }}
            >
              Pesan akan dilanjutkan melalui WhatsApp.
            </p>

          </form>

        </div>

      </div>
    </section>
  )
}
