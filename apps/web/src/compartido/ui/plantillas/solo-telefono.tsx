import type { ReactNode } from 'react';
import { IconoTelefono } from '../atomos/iconos';
import { Logo } from '../atomos/logo';

export function SoloTelefono({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <div className="min-h-dvh md:hidden">{children}</div>
      <main className="hidden min-h-dvh flex-col items-center justify-center gap-5 px-12 text-center md:flex">
        <Logo tamano="grande" icono={<IconoTelefono tamano={30} />} />
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">Abre esta app en tu teléfono</h1>
        <p className="max-w-[420px] leading-normal text-tenue">Por ahora solo está diseñada para pantallas de teléfono.</p>
      </main>
    </>
  );
}
