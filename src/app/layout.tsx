import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';

import { GuionTema } from '@/components/guion-tema';

import './globals.css';

/** Inter se descarga en el build y se sirve desde el propio sitio. */
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--fuente-inter',
});

/** En GitHub Pages el sitio cuelga de /finanzas-app, no de la raiz. */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const metadata: Metadata = {
  title: 'Finanzas',
  description: 'Finanzas personales privadas: gastos, presupuestos y ahorro.',
  applicationName: 'Finanzas',
  formatDetection: { telephone: false, date: false, address: false, email: false },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Finanzas' },
  robots: { index: false, follow: false },
  manifest: `${base}/manifest.webmanifest`,
  // Next emite `mobile-web-app-capable`; iOS anterior a 16.4 mira el meta
  // con prefijo apple, asi que lo añadimos a mano.
  other: { 'apple-mobile-web-app-capable': 'yes' },
  icons: {
    icon: [
      { url: `${base}/icono.svg`, type: 'image/svg+xml' },
      { url: `${base}/favicon.png`, sizes: '48x48', type: 'image/png' },
    ],
    apple: [{ url: `${base}/apple-touch-icon.png`, sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  // Deja hueco bajo la barra de estado cuando se instala en el iPhone
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f5f8' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1116' },
  ],
};

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <head>
        <GuionTema />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
