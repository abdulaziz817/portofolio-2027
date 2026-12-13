
'use client'

import Link from 'next/link'


const categories = [
  {
    number: '001',
    title: 'Desain Grafis.',
    label: 'DESAIN GRAFIS',
    description:
      'Kumpulan karya desain visual, eksplorasi tipografi, komposisi, dan kebutuhan branding.',
    href: '/desain-grafis',
    count: '01 — 06',
  },
  {
    number: '002',
    title: 'Fotografi.',
    label: 'FOTOGRAFI',
    description:
      'Dokumentasi visual, fotografi potret, produk, dan eksplorasi momen melalui lensa.',
    href: '/fotografi',
    count: '01 — 06',
  },
  {
    number: '003',
    title: 'Pengembangan Web.',
    label: 'PENGEMBANGAN WEB',
    description:
      'Kumpulan proyek pembuatan website, pengembangan antarmuka, dan pengalaman digital.',
    href: '/web-development',
    count: '01 — 06',
  },
]


export default function Projects() {
  return (
    <section id="projects" className="projects-section">

      <div className="projects-header">
        <p className="section-label reveal">
          Karya & Proyek
        </p>

        <h2 className="font-display font-bold text-gradient-dim reveal">
          Karya Pilihan.
        </h2>

        <p className="projects-description reveal">
          Eksplorasi karya dan proyek kreatif dalam bidang desain
          visual, fotografi, dan pengembangan digital.
        </p>
      </div>

      <div className="projects-grid">
        {categories.map((category) => (
          <Link
            key={category.number}
            href={category.href}
            className="project-category-card reveal"
          >
            <div className="category-card-top">
              <span>PORTOFOLIO / {category.number}</span>
              <span>{category.count}</span>
            </div>

            <div className="category-card-content">

              <div className="category-main">
                <p className="category-label">
                  KATEGORI KARYA
                </p>

                <h3>{category.title}</h3>

                <p className="category-description">
                  {category.description}
                </p>
              </div>

              <div className="category-card-action">
                <span>Lihat Semua Karya</span>
                <span className="category-arrow">↗</span>
              </div>

            </div>

            <div className="category-card-bottom">
              <span>{category.label}</span>
              <span>EXPLORE COLLECTION ↗</span>
            </div>

          </Link>
        ))}
      </div>

    </section>
  )
}
