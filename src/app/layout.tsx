import type { Metadata, Viewport } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'Finanzas',
  description: 'Finanzas personales privadas: gastos, presupuestos y ahorro.',
  applicationName: 'Finanzas',
  formatDetection: { telephone: false, date: false, address: false, email: false },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Finanzas' },
  robots: { index: false, follow: false },
  manifest: '/manifest.webmanifest',
  // Next emite `mobile-web-app-capable`; iOS anterior a 16.4 mira el meta
  // con prefijo apple, asi que lo añadimos a mano.
  other: { 'apple-mobile-web-app-capable': 'yes' },
  icons: {
    icon: [
      { url: '/icono.svg', type: 'image/svg+xml' },
      { url: '/favicon.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  // Deja hueco bajo la barra de estado cuando se instala en el iPhone
  viewportFit: 'cover',
  themeColor: '#f6f7f9',
};

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
