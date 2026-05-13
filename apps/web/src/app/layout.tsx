import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Cuánto Cuesta Lima — precios reales por distrito',
    template: '%s · Cuánto Cuesta Lima',
  },
  description:
    'Conoce cuánto cuesta tu canasta esta semana en Lima. Precios reales de mercados, supermercados, bodegas y grifos, reportados por la comunidad.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    siteName: 'Cuánto Cuesta Lima',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <Link href="/" className="text-lg font-bold">
              💰 Cuánto Cuesta <span className="text-primary">Lima</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/mapa" className="hover:text-primary">
                Mapa
              </Link>
              <Link href="/canasta" className="hover:text-primary">
                Mi canasta
              </Link>
              <Link href="/login" className="btn btn-primary h-9 px-3 text-sm">
                Ingresar
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto min-h-[calc(100vh-65px-65px)] max-w-6xl px-6 py-8">{children}</main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 text-xs text-ink-muted">
            <span>© {new Date().getFullYear()} Cuánto Cuesta Lima</span>
            <Link href="/acerca" className="hover:text-primary">
              ¿Qué es esto?
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
