import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Guzmán Academy', template: '%s · Guzmán Academy' },
  description: 'Plataforma de Guzmán Academy: estudiantes, profesores y equipo de Pedro Guzmán.',
  robots: { index: false, follow: false },
  icons: { icon: '/img/logo_icon.png', apple: '/img/icon-192.png' },
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = { themeColor: '#001A35', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&family=Montserrat:wght@600;700;800&family=Open+Sans:wght@500;700&family=Playfair+Display:wght@600;700&display=swap"
        />
      </head>
      <body>
        <div className="dash">{children}</div>
      </body>
    </html>
  )
}
