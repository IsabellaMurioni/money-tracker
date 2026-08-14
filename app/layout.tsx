import React from "react"
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { AmbientGlow } from '@/components/ambient-glow'
import './globals.css'

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

export const metadata: Metadata = {
  title: 'Control de Gastos - Isabella',
  description: 'Aplicacion de control de gastos personales',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
  // Makes "Add to Home Screen" on iOS behave like a standalone app (own
  // window chrome, no Safari UI) rather than just a bookmark - still the
  // same Next.js web app, no native code involved.
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Control de Gastos',
  },
}

// viewportFit: 'cover' is what actually makes env(safe-area-inset-*) resolve
// to real values on iPhone (the content is allowed to extend under the
// notch/home-indicator area instead of being letterboxed above it) - without
// this, .pb-safe/.pt-safe in globals.css would always compute to 0.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#010103',
  colorScheme: 'dark',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        <AmbientGlow />
        {children}
        <Analytics />
      </body>
    </html>
  )
}
