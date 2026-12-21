import type { Metadata } from 'next';
import './globals.css';
import './blades-theme.css';
import { BladesNav } from '@/components/BladesNav';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '/Steam360';

export const metadata: Metadata = {
  title: 'Steam360 - Classic ShaoScore & Achievements for Steam',
  description: 'Independent achievement platform inspired by the classic Xbox 360 dashboard.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="blades-light relative min-h-screen font-sans text-slate-900 antialiased">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-60"
        >
          <img
            src={`${BASE_PATH}/blades/light/wing.svg`}
            alt=""
            className="absolute -left-24 top-16 h-[75vh] w-auto select-none object-contain"
          />
          <img
            src={`${BASE_PATH}/blades/light/wing_rt.svg`}
            alt=""
            className="absolute -right-24 top-20 h-[75vh] w-auto select-none object-contain"
          />
        </div>
        <BladesNav />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-slate-600">
          Steam360 is an independent fan project and is not affiliated with Valve or Microsoft.
        </footer>
      </body>
    </html>
  );
}
