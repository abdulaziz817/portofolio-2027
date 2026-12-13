
'use client'

import Image from 'next/image'

export default function About() {
  return (
    <section id="about" className="about-section relative overflow-hidden">

      {/* BACKGROUND DECORATION */}
      <div className="about-bg-circle about-bg-circle-one" />
      <div className="about-bg-circle about-bg-circle-two" />

      {/* MAIN LAYOUT */}
      <div className="about-layout">

        {/* LEFT - PROFILE INFORMATION */}
        <div className="about-content">

          {/* GREETING */}
          <div className="about-greeting reveal">
            <span className="about-greeting-dot" />
            Hallo..!
          </div>

          {/* HEADING */}
          <h2 className="font-display font-bold text-gradient-dim reveal about-heading">
            Kreativitas Bertemu
            <br />
            <span className="about-accent">Teknologi.</span>
          </h2>

                  

{/* DESCRIPTION */}
<div className="about-description">
  <p className="reveal">
    Saya <strong>Abdul Aziz</strong>, mahasiswa S1 Sistem
    Informasi di Universitas Terbuka dengan ketertarikan
    pada dunia teknologi dan industri kreatif. Saya
    mengeksplorasi berbagai bidang, mulai dari desain
    grafis, pengembangan website, hingga fotografi
    melalui berbagai proyek digital.
  </p>

  <p className="reveal">
    Senang mengubah ide menjadi karya, mempelajari hal
    baru, dan terus mengembangkan kemampuan untuk
    menciptakan solusi digital yang kreatif dan fungsional.
  </p>
</div>



          {/* SPECIALTIES */}
          <div className="about-specialties reveal">
            <div className="about-specialty">
              <span>▣</span>
              Desain Grafis
            </div>

            <div className="about-specialty">
              <span>⌘</span>
              Pengembangan Web
            </div>

            <div className="about-specialty">
              <span>▣</span>
              Fotografi
            </div>
          </div>

      

          {/* AVAILABILITY */}
          <div className="available-badge reveal">
            <span className="available-dot" />
            Terbuka untuk Peluang
          </div>

        </div>

        {/* RIGHT - PROFILE PHOTO */}
        <div className="about-visual reveal">

          {/* BLUE BACKGROUND */}
          <div className="about-photo-backdrop" />

          {/* CIRCLE DECORATION */}
          <div className="about-photo-circle" />

          {/* DOT PATTERN */}
          <div className="about-dot-pattern">
            {Array.from({ length: 15 }).map((_, i) => (
              <span key={i} />
            ))}
          </div>

          {/* PHOTO FRAME */}
          <div className="about-photo-frame">
            <Image
              src="/profile.jpg"
              alt="Foto profil Abdul Aziz"
              fill
              priority
              sizes="(max-width: 480px) 75vw, (max-width: 900px) 280px, 260px"
              style={{
                objectFit: 'cover',
                objectPosition: 'center',
              }}
            />
          </div>

          {/* STATUS CARD */}
          <div className="about-status-card">
            <span className="about-status-dot" />
            <span>Terbuka untuk Kolaborasi</span>
          </div>

          {/* NAME CARD */}
          <div className="about-name-card">
            <div>
              <h3>Abdul Aziz</h3>
              <p>Digital Creative</p>
            </div>

            <span className="about-name-arrow">↗</span>
          </div>

          {/* DECORATIVE NUMBER */}
          <span className="about-number font-mono">01</span>

        </div>
      </div>

      {/* RESPONSIVE STYLE */}
      <style jsx>{`

        /* =================================
           MAIN SECTION
        ================================= */

        .about-section {
          position: relative;
          box-sizing: border-box;
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: clamp(4rem, 8vw, 7rem) clamp(1rem, 4vw, 3rem);
          overflow: hidden;
        }

        .about-section * {
          box-sizing: border-box;
        }

        /* =================================
           MAIN LAYOUT
        ================================= */

        .about-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 260px;
          align-items: center;
          gap: clamp(2rem, 5vw, 4rem);
          width: 100%;
        }

        .about-content {
          position: relative;
          z-index: 2;
          width: 100%;
          min-width: 0;
          max-width: 560px;
        }

        /* =================================
           BACKGROUND DECORATION
        ================================= */

        .about-bg-circle {
          position: absolute;
          border: 1px solid rgba(48, 69, 213, 0.09);
          border-radius: 50%;
          pointer-events: none;
        }

        .about-bg-circle-one {
          width: 300px;
          height: 300px;
          top: 3%;
          right: -12%;
        }

        .about-bg-circle-two {
          width: 180px;
          height: 180px;
          bottom: 5%;
          left: -12%;
        }

        /* =================================
           GREETING
        ================================= */

        .about-greeting {
          display: inline-flex;
          align-items: center;
          gap: 0.7rem;
          padding: 0.55rem 1rem;
          border: 1px solid var(--border);
          border-radius: 30px;
          background: var(--surface);
          color: var(--text-primary);
          font-size: 0.85rem;
        }

        .about-greeting-dot {
          width: 9px;
          height: 9px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #3045d5;
          box-shadow: 0 0 0 4px rgba(48, 69, 213, 0.1);
        }

        /* =================================
           HEADING
        ================================= */

        .about-heading {
          font-size: clamp(2rem, 4vw, 3rem);
          letter-spacing: -0.03em;
          line-height: 1.2;
          margin-top: 1.5rem;
          margin-bottom: 1.8rem;
          overflow-wrap: break-word;
        }

        .about-accent {
          color: #3045d5;
        }

        /* =================================
           DESCRIPTION
        ================================= */

        
.about-description {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  max-width: 560px;
  text-align: left;
}

.about-description p {
  font-size: 0.9rem;
  line-height: 1.75;
  color: var(--text-secondary);
  text-align: left;
  text-indent: 0;
}

.about-description strong {
  color: var(--text-primary);
  font-weight: 700;
}


        /* =================================
           SPECIALTIES
        ================================= */

        .about-specialties {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.8rem;
          margin-top: 1.5rem;
        }

        .about-specialty {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding-right: 0.8rem;
          border-right: 1px solid var(--border);
          color: var(--text-primary);
          font-size: 0.8rem;
          white-space: nowrap;
        }

        .about-specialty:last-child {
          border-right: none;
        }

        .about-specialty span {
          color: #3045d5;
          font-size: 1rem;
          flex-shrink: 0;
        }

        /* =================================
           SKILLS
        ================================= */

        .about-skills {
          display: flex;
          flex-wrap: wrap;
          gap: 0.6rem;
          margin-top: 1.2rem;
        }

        .about-skills span {
          padding: 0.45rem 0.8rem;
          border: 1px solid var(--border);
          border-radius: 4px;
          background: var(--surface);
          color: var(--text-secondary);
          font-family: var(--font-mono);
          font-size: 0.65rem;
          transition:
            border-color 0.25s ease,
            color 0.25s ease,
            transform 0.25s ease;
        }

        .about-skills span:hover {
          border-color: #3045d5;
          color: #3045d5;
          transform: translateY(-2px);
        }

        /* =================================
           AVAILABILITY
        ================================= */

        .available-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.6rem;
          margin-top: 1.5rem;
          max-width: 100%;
          color: var(--text-primary);
          font-size: 0.8rem;
        }

        .available-dot {
          width: 9px;
          height: 9px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #16bd72;
          box-shadow: 0 0 0 4px rgba(22, 189, 114, 0.1);
        }

        /* =================================
           PHOTO AREA
        ================================= */

        .about-visual {
          position: relative;
          width: 100%;
          max-width: 260px;
          height: 410px;
          margin: 0 auto;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          isolation: isolate;
        }

        /* BLUE BACKDROP */

        .about-photo-backdrop {
          position: absolute;
          width: 58%;
          height: 60%;
          top: 5%;
          left: 0;
          border-radius: 22px;
          background: linear-gradient(
            145deg,
            #3548e8,
            #2632b8
          );
          transform: translate(-5%, -3%);
        }

        /* CIRCLE */

        .about-photo-circle {
          position: absolute;
          width: 115%;
          aspect-ratio: 1;
          border: 1px solid rgba(48, 69, 213, 0.12);
          border-radius: 50%;
          top: -15%;
          left: 5%;
          pointer-events: none;
        }

        /* DOT PATTERN */

        .about-dot-pattern {
          position: absolute;
          top: 16%;
          right: -4%;
          display: grid;
          grid-template-columns: repeat(5, 5px);
          gap: 10px;
          z-index: 2;
        }

        .about-dot-pattern span {
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: #2632b8;
        }

        /* PHOTO FRAME */

        .about-photo-frame {
          position: absolute;
          width: 88%;
          height: 74%;
          top: 5%;
          right: 1%;
          overflow: hidden;
          border: 6px solid rgba(255, 255, 255, 0.95);
          border-radius: 20px;
          background: #eee;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.09);
          z-index: 1;
        }

        /* =================================
           STATUS CARD
        ================================= */

        .about-status-card {
          position: absolute;
          left: -3%;
          bottom: 23%;
          z-index: 5;
          display: flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.7rem 0.85rem;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.96);
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
          font-size: 0.65rem;
          color: var(--text-primary);
          white-space: nowrap;
        }

        .about-status-dot {
          width: 8px;
          height: 8px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #16bd72;
          box-shadow: 0 0 0 4px rgba(22, 189, 114, 0.1);
        }

        /* =================================
           NAME CARD
        ================================= */

        .about-name-card {
          position: absolute;
          right: -1%;
          bottom: 3%;
          z-index: 6;
          width: 78%;
          min-height: 62px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          padding: 0.8rem 1rem;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.97);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.09);
        }

        .about-name-card h3 {
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .about-name-card p {
          margin-top: 0.2rem;
          font-size: 0.68rem;
          color: var(--text-secondary);
        }

        .about-name-arrow {
          font-size: 1.5rem;
          color: var(--text-primary);
          flex-shrink: 0;
        }

        /* =================================
           DECORATIVE NUMBER
        ================================= */

        .about-number {
          position: absolute;
          bottom: -1%;
          left: 0;
          z-index: 0;
          font-size: 4rem;
          font-weight: 700;
          color: rgba(48, 69, 213, 0.07);
        }

        /* =================================
           LAPTOP SMALL
           1024px - 901px
        ================================= */

        @media (max-width: 1024px) and (min-width: 901px) {
          .about-layout {
            grid-template-columns: minmax(0, 1fr) 240px;
            gap: 2rem;
          }

          .about-visual {
            max-width: 240px;
          }

          .about-heading {
            font-size: clamp(2rem, 3.5vw, 2.6rem);
          }
        }

        /* =================================
           TABLET
           900px AND BELOW
        ================================= */

        @media (max-width: 900px) {
          .about-section {
            padding: 5rem clamp(1.5rem, 5vw, 3rem);
          }

          .about-layout {
            grid-template-columns: minmax(0, 1fr);
            gap: 3rem;
          }

          .about-content {
            max-width: 700px;
          }

          .about-description {
            max-width: 650px;
          }

          .about-visual {
            width: 100%;
            max-width: 280px;
            height: 410px;
          }

          .about-photo-frame {
            width: 88%;
            height: 74%;
          }

          .about-status-card {
            left: -2%;
          }
        }

        /* =================================
           TABLET PORTRAIT
           768px - 900px
        ================================= */

        @media (min-width: 768px) and (max-width: 900px) {
          .about-layout {
            gap: 2.5rem;
          }

          .about-heading {
            font-size: 2.8rem;
          }

          .about-description p {
            font-size: 0.95rem;
          }

          .about-visual {
            max-width: 300px;
          }
        }

        /* =================================
           MOBILE
           481px - 767px
        ================================= */

        @media (max-width: 767px) {
          .about-section {
            padding: 4.5rem clamp(1.25rem, 5vw, 2rem);
          }

          .about-layout {
            gap: 2.5rem;
          }

          .about-content {
            max-width: 100%;
          }

          .about-heading {
            font-size: clamp(2rem, 6vw, 2.7rem);
            margin-top: 1.2rem;
            margin-bottom: 1.4rem;
          }

          .about-description p {
            font-size: 0.88rem;
            line-height: 1.85;
          }

          .about-specialties {
            gap: 0.7rem;
          }

          .about-specialty {
            font-size: 0.75rem;
            padding-right: 0.7rem;
          }

          .about-visual {
            max-width: 270px;
            height: 390px;
          }

          .about-photo-frame {
            width: 88%;
            height: 74%;
            border-width: 5px;
          }

          .about-name-card {
            width: 80%;
          }
        }

        /* =================================
           SMALL MOBILE
           320px - 480px
        ================================= */

        @media (max-width: 480px) {
          .about-section {
            padding: 3.8rem 1.1rem;
          }

          .about-layout {
            gap: 2rem;
          }

          .about-greeting {
            font-size: 0.78rem;
            padding: 0.5rem 0.85rem;
          }

          .about-heading {
            font-size: clamp(1.85rem, 7.5vw, 2.2rem);
            line-height: 1.2;
            margin-top: 1.1rem;
            margin-bottom: 1.2rem;
          }

          .about-description {
            gap: 0.7rem;
          }

          .about-description p {
            font-size: 0.83rem;
            line-height: 1.8;
          }

          .about-specialties {
            gap: 0.65rem;
            margin-top: 1.2rem;
          }

          .about-specialty {
            font-size: 0.7rem;
            gap: 0.4rem;
            padding-right: 0.55rem;
          }

          .about-skills {
            gap: 0.5rem;
            margin-top: 1rem;
          }

          .about-skills span {
            font-size: 0.62rem;
            padding: 0.4rem 0.65rem;
          }

          .available-badge {
            margin-top: 1.2rem;
            font-size: 0.75rem;
          }

          .about-visual {
            width: min(100%, 250px);
            max-width: 250px;
            height: 370px;
          }

          .about-photo-frame {
            width: 88%;
            height: 74%;
            top: 5%;
            right: 1%;
            border-width: 5px;
            border-radius: 16px;
          }

          .about-photo-backdrop {
            border-radius: 18px;
          }

          .about-photo-circle {
            width: 112%;
          }

          .about-dot-pattern {
            right: -2%;
            gap: 8px;
          }

          .about-status-card {
            left: -1%;
            bottom: 23%;
            padding: 0.6rem 0.7rem;
            font-size: 0.58rem;
            gap: 0.45rem;
          }

          .about-name-card {
            right: 0;
            bottom: 3%;
            width: 82%;
            min-height: 58px;
            padding: 0.7rem 0.8rem;
          }

          .about-name-card h3 {
            font-size: 0.76rem;
          }

          .about-name-card p {
            font-size: 0.65rem;
          }

          .about-number {
            font-size: 3.2rem;
          }
        }

        /* =================================
           VERY SMALL MOBILE
           320px - 360px
        ================================= */

        @media (max-width: 360px) {
          .about-section {
            padding-left: 1rem;
            padding-right: 1rem;
          }

          .about-heading {
            font-size: 1.8rem;
          }

          .about-description p {
            font-size: 0.8rem;
          }

          .about-specialties {
            gap: 0.5rem;
          }

          .about-specialty {
            font-size: 0.66rem;
            padding-right: 0.45rem;
          }

          .about-visual {
            max-width: 235px;
            height: 350px;
          }

          .about-status-card {
            font-size: 0.55rem;
            padding: 0.55rem 0.6rem;
          }

          .about-name-card {
            width: 83%;
          }
        }

        /* =================================
           LARGE DESKTOP
           1440px AND ABOVE
        ================================= */

        @media (min-width: 1440px) {
          .about-section {
            padding-top: 7rem;
            padding-bottom: 7rem;
          }

          .about-layout {
            gap: 5rem;
          }
        }

        /* =================================
           ACCESSIBILITY
        ================================= */

        @media (prefers-reduced-motion: reduce) {
          .about-skills span {
            transition: none;
          }
        }

      `}</style>
    </section>
  )
}
