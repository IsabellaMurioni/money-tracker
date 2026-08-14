import type { MetadataRoute } from 'next'

// Lets iOS/Android treat "Add to Home Screen" as a real (if still purely
// web-based) app install: own icon, own name, standalone window, matches
// the brand's dark background. No native code - this is standard Next.js
// App Router metadata, auto-served at /manifest.webmanifest.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Control de Gastos',
    short_name: 'Gastos',
    description: 'Aplicacion de control de gastos personales',
    start_url: '/',
    display: 'standalone',
    background_color: '#010103',
    theme_color: '#010103',
    icons: [
      {
        src: '/icon-dark-32x32.png',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}
