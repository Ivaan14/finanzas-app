import type { Metadata, Viewport } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'Finanzas',
  description: 'Finanzas personales privadas: gastos, presupuestos y ahorro.',
  applicationName: 'Finanzas',
  formatDetection: { telephone: false, date: false, address: false, email: false },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Finanzas' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#f6f7f9',
};

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
