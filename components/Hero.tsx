
'use client'

export default function Hero() {
  return (
    <section
      id="hero"
      className="hero-section relative flex min-h-screen items-center justify-center overflow-hidden px-8 pb-16 pt-32 text-center"
    >
      {/* BACKGROUND GLOW */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: 800,
          height: 800,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.02) 40%, transparent 70%)',
        }}
      />

      {/* MAIN CONTENT */}
      <div className="relative z-10 w-full">

        {/* SMALL LABEL */}
        <div className="hero-animate hero-animate-1 hero-label">
          <span className="hero-label-line" />
          DIGITAL CREATIVE PORTFOLIO
          <span className="hero-label-line" />
        </div>

        {/* NAME */}
        <h1 className="hero-animate hero-animate-2 font-display font-extrabold leading-none tracking-tight hero-title">

          <span className="hero-greeting">
            Halo, Saya
          </span>

          <span className="hero-name">
            Abdul Aziz
          </span>

        </h1>

        {/* DESCRIPTION */}
        <p className="hero-animate hero-animate-3 font-mono mx-auto hero-description">
          Membangun hal nyata, belajar setiap hari.
        </p>

        {/* BUTTONS */}
        <div className="hero-animate hero-animate-4 flex flex-wrap gap-4 justify-center hero-actions">

          <a href="#projects" className="btn-primary">
            <span>Lihat Proyek</span>
          </a>

          <a href="#contact" className="btn-secondary">
            Hubungi Saya
          </a>

        </div>

      </div>

      <style jsx>{`

        /* =================================
           HERO
        ================================= */

        .hero-section {
          width: 100%;
          min-height: 100vh;
          min-height: 100svh;
          padding-left: 24px;
          padding-right: 24px;
        }

        /* =================================
           LABEL
        ================================= */

        .hero-label {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 2rem;
          color: var(--text-secondary);
          font-family: var(--font-mono);
          font-size: 0.68rem;
          letter-spacing: 0.17em;
          opacity: 0.8;
        }

        .hero-label-line {
          width: 24px;
          height: 1px;
          background: currentColor;
          opacity: 0.5;
        }

        /* =================================
           TITLE
        ================================= */

        .hero-title {
          font-size: clamp(2rem, 5vw, 4.5rem);
          margin-bottom: 0;
          line-height: 0.92;
        }

        .hero-greeting {
          display: block;
          margin-bottom: 1.7rem;
          font-size: clamp(1rem, 2.5vw, 2.25rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          background: linear-gradient(
            135deg,
            #222222,
            #666666
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .hero-name {
          display: block;
          font-size: inherit;
          background: linear-gradient(
            135deg,
            #000000 0%,
            #1a1a1a 40%,
            #555555 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        /* =================================
           DESCRIPTION
        ================================= */

        .hero-description {
          font-size: 0.85rem;
          font-weight: 300;
          color: var(--text-secondary);
          letter-spacing: 0.08em;
          max-width: 500px;
          line-height: 1.8;
          margin-top: 1.8rem;
          margin-bottom: 3rem;
        }

        /* =================================
           BUTTONS
        ================================= */

        .hero-actions {
          align-items: center;
        }

        /* =================================
           TABLET
        ================================= */

        @media (max-width: 900px) {
          .hero-section {
            padding-top: 120px;
            padding-bottom: 60px;
          }

          .hero-title {
            font-size: clamp(2.5rem, 7vw, 4rem);
          }
        }

        /* =================================
           MOBILE
        ================================= */

        @media (max-width: 600px) {
          .hero-section {
            padding-left: 20px;
            padding-right: 20px;
            padding-top: 110px;
            padding-bottom: 50px;
          }

          .hero-label {
            font-size: 0.58rem;
            letter-spacing: 0.12em;
            gap: 8px;
            margin-bottom: 1.8rem;
          }

          .hero-label-line {
            width: 16px;
          }

          .hero-title {
            font-size: clamp(2.5rem, 9vw, 3.5rem);
          }

          .hero-greeting {
            font-size: clamp(1.2rem, 5vw, 1.8rem);
            margin-bottom: 1.4rem;
          }

          .hero-description {
            font-size: 0.75rem;
            letter-spacing: 0.045em;
            margin-top: 1.5rem;
            margin-bottom: 2.3rem;
          }

          .hero-actions {
            gap: 12px;
          }
        }

        /* =================================
           SMALL MOBILE
        ================================= */

        @media (max-width: 380px) {
          .hero-title {
            font-size: clamp(2.2rem, 9vw, 2.8rem);
          }

          .hero-label {
            font-size: 0.52rem;
          }
        }

      `}</style>
    </section>
  )
}
