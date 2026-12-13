
'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const WEBSITES = [
  {
    src: '/profile.jpg',
    title: 'Website Project 01',
    category: 'Web Development',
  },
  {
    src: '/profile.jpg',
    title: 'Website Project 02',
    category: 'Landing Page',
  },
  {
    src: '/profile.jpg',
    title: 'Website Project 03',
    category: 'UI/UX Design',
  },
  {
    src: '/profile.jpg',
    title: 'Website Project 04',
    category: 'Personal Website',
  },
  {
    src: '/profile.jpg',
    title: 'Website Project 05',
    category: 'Frontend Development',
  },
  {
    src: '/profile.jpg',
    title: 'Website Project 06',
    category: 'Web Design',
  },
]

export default function WebDevelopmentGallery() {
  const [selected, setSelected] = useState<number | null>(null)
  const router = useRouter()

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push('/#projects')
    }
  }

  return (
    <main className="gallery-page">

      <header className="gallery-header">

        <button
          type="button"
          onClick={handleBack}
          className="gallery-back"
        >
          <span>←</span>
          Kembali
        </button>

        <div className="gallery-heading">
          <p className="gallery-eyebrow">
            PORTOFOLIO / 003
          </p>

          <h1>
            Pengembangan Web<span>.</span>
          </h1>

          <p>
            Kumpulan proyek pembuatan website, eksplorasi
            antarmuka, teknologi, dan pengalaman digital.
          </p>
        </div>

        <div className="gallery-meta">
          <span>SELECTED WORKS</span>
          <span>
            {String(WEBSITES.length).padStart(2, '0')} KARYA
          </span>
        </div>

      </header>

      <section className="gallery-grid">

        {WEBSITES.map((website, index) => (
          <button
            key={index}
            type="button"
            className="gallery-item"
            onClick={() => setSelected(index)}
            aria-label={`Lihat ${website.title}`}
          >
            <div className="gallery-image">

              <Image
                src={website.src}
                alt={website.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                style={{ objectFit: 'contain' }}
              />

              <div className="gallery-image-overlay">
                <span>LIHAT KARYA ↗</span>
              </div>

            </div>

            <div className="gallery-item-info">
              <div>
                <h3>{website.title}</h3>
                <p>{website.category}</p>
              </div>

              <span className="gallery-item-number">
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>
          </button>
        ))}

      </section>

      {selected !== null && (
        <div
          className="gallery-lightbox"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau proyek"
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setSelected(null)}
            aria-label="Tutup gambar"
          >
            ×
          </button>

          <button
            type="button"
            className="lightbox-nav lightbox-prev"
            aria-label="Proyek sebelumnya"
            onClick={(event) => {
              event.stopPropagation()
              setSelected(
                (selected - 1 + WEBSITES.length) %
                WEBSITES.length
              )
            }}
          >
            ‹
          </button>

          <div
            className="lightbox-content"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="lightbox-image">
              <Image
                src={WEBSITES[selected].src}
                alt={WEBSITES[selected].title}
                fill
                sizes="90vw"
                style={{ objectFit: 'contain' }}
              />
            </div>

            <div className="lightbox-caption">
              <span>{WEBSITES[selected].title}</span>

              <span>
                {String(selected + 1).padStart(2, '0')}
                {' / '}
                {String(WEBSITES.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="lightbox-nav lightbox-next"
            aria-label="Proyek berikutnya"
            onClick={(event) => {
              event.stopPropagation()
              setSelected(
                (selected + 1) % WEBSITES.length
              )
            }}
          >
            ›
          </button>
        </div>
      )}

    </main>
  )
}
