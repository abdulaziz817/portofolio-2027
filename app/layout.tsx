
 // CREATED BY ALGHIFF

import type { Metadata, Viewport } from 'next'
import './globals.css'
import ClientShell from '@/components/ClientShell'
import Chatbot from '@/components/ui/Chatbot'

export const metadata: Metadata = {
  title: 'Abdul Aziz | Portofolio',
  description:
    'Portofolio Abdul Aziz yang menampilkan profil, keahlian, pendidikan, pengalaman, serta proyek di bidang desain grafis, fotografi, dan pengembangan web.',

  authors: [{ name: 'Abdul Aziz' }],
  creator: 'Abdul Aziz',

  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'Portofolio Abdul Aziz',
    title: 'Abdul Aziz | Portofolio',
    description:
      'Kenali Abdul Aziz melalui profil, keahlian, riwayat pendidikan, pengalaman, dan berbagai proyek kreatif di bidang teknologi dan digital.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Portofolio Abdul Aziz',
      },
    ],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="antialiased">
        <ClientShell>
          {children}
        </ClientShell>

        <Chatbot />
      </body>
    </html>
  )
}
