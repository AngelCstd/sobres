import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { SoloTelefono } from '@/compartido/ui/plantillas/solo-telefono';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: 'Presupuestos',
  description: 'Tu presupuesto por sobres.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#efece6',
};

export default function DisenoRaiz({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="es-MX" className={inter.variable}>
      <body className="font-sans antialiased">
        <SoloTelefono>{children}</SoloTelefono>
      </body>
    </html>
  );
}
