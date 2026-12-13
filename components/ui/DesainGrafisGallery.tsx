'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const DESIGNS = [
  {
    src: '/es mamang.jpg',
    title: 'Desain Grafis 01',
    category: 'Visual Design',
  },
  {
    src: '/es mamang1.jpg',
    title: 'Desain Grafis 02',
    category: 'Graphic Design',
  },
  {
    src: '/es mamang2.jpg',
    title: 'Desain Grafis 03',
    category: 'Branding',
  },
  {
    src: '/es mamang3.jpg',
    title: 'Desain Grafis 04',
    category: 'Visual Design',
  },
  {
    src: '/es mamang4.jpg',
    title: 'Desain Grafis 05',
    category: 'Creative Design',
  },
  {
    src: '/es mamang5.jpg',
    title: 'Desain Grafis 06',
    category: 'Graphic Design',
  },
]

export default function DesainGrafisGallery() {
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

      {/* HEADER */}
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
            PORTOFOLIO / 001
          </p>

          <h1>
            Desain Grafis<span>.</span>
          </h1>

          <p>
            Kumpulan eksplorasi visual, komposisi, tipografi,
            dan berbagai karya desain kreatif.
          </p>
        </div>

        <div className="gallery-meta">
          <span>SELECTED WORKS</span>
          <span>
            {String(DESIGNS.length).padStart(2, '0')} KARYA
          </span>
        </div>

      </header>

      {/* GALLERY */}
      <section className="gallery-grid">

        {DESIGNS.map((design, index) => (
          <button
            key={index}
            type="button"
            className="gallery-item"
            onClick={() => setSelected(index)}
            aria-label={`Lihat ${design.title}`}
          >
            <div className="gallery-image">

              <Image
                src={design.src}
                alt={design.title}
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
                <h3>{design.title}</h3>
                <p>{design.category}</p>
              </div>

              <span className="gallery-item-number">
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>
          </button>
        ))}

      </section>

      {/* LIGHTBOX */}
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
                (selected - 1 + DESIGNS.length) % DESIGNS.length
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
                src={DESIGNS[selected].src}
                alt={DESIGNS[selected].title}
                fill
                sizes="90vw"
                style={{ objectFit: 'contain' }}
              />
            </div>

            <div className="lightbox-caption">
              <span>{DESIGNS[selected].title}</span>

              <span>
                {String(selected + 1).padStart(2, '0')}
                {' / '}
                {String(DESIGNS.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="lightbox-nav lightbox-next"
            aria-label="Karya berikutnya"
            onClick={(event) => {
              event.stopPropagation()
              setSelected((selected + 1) % DESIGNS.length)
            }}
          >
            ›
          </button>
        </div>
      )}

    </main>
  )
}