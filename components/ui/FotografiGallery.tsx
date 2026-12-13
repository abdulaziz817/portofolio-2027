
'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const PHOTOGRAPHS = [
  {
    src: '/profile.jpg',
    title: 'Fotografi 01',
    category: 'Portrait Photography',
  },
  {
    src: '/profile.jpg',
    title: 'Fotografi 02',
    category: 'Product Photography',
  },
  {
    src: '/profile.jpg',
    title: 'Fotografi 03',
    category: 'Street Photography',
  },
  {
    src: '/profile.jpg',
    title: 'Fotografi 04',
    category: 'Nature Photography',
  },
  {
    src: '/profile.jpg',
    title: 'Fotografi 05',
    category: 'Creative Photography',
  },
  {
    src: '/profile.jpg',
    title: 'Fotografi 06',
    category: 'Portrait Photography',
  },
]

export default function FotografiGallery() {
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
            PORTOFOLIO / 002
          </p>

          <h1>
            Fotografi<span>.</span>
          </h1>

          <p>
            Kumpulan karya fotografi, dokumentasi visual,
            eksplorasi cahaya, perspektif, dan momen melalui lensa.
          </p>
        </div>

        <div className="gallery-meta">
          <span>SELECTED WORKS</span>
          <span>
            {String(PHOTOGRAPHS.length).padStart(2, '0')} KARYA
          </span>
        </div>

      </header>

      <section className="gallery-grid">

        {PHOTOGRAPHS.map((photo, index) => (
          <button
            key={index}
            type="button"
            className="gallery-item"
            onClick={() => setSelected(index)}
            aria-label={`Lihat ${photo.title}`}
          >
            <div className="gallery-image">

              <Image
                src={photo.src}
                alt={photo.title}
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
                <h3>{photo.title}</h3>
                <p>{photo.category}</p>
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
          aria-label="Pratinjau karya"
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
            aria-label="Karya sebelumnya"
            onClick={(event) => {
              event.stopPropagation()
              setSelected(
                (selected - 1 + PHOTOGRAPHS.length) %
                PHOTOGRAPHS.length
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
                src={PHOTOGRAPHS[selected].src}
                alt={PHOTOGRAPHS[selected].title}
                fill
                sizes="90vw"
                style={{ objectFit: 'contain' }}
              />
            </div>

            <div className="lightbox-caption">
              <span>{PHOTOGRAPHS[selected].title}</span>

              <span>
                {String(selected + 1).padStart(2, '0')}
                {' / '}
                {String(PHOTOGRAPHS.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="lightbox-nav lightbox-next"
            aria-label="Karya berikutnya"
            onClick={(event) => {
              event.stopPropagation()
              setSelected(
                (selected + 1) % PHOTOGRAPHS.length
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
