import type { ReactNode } from 'react';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAtras } from '@/compartido/ui/atomos/iconos';

type PropiedadesDelMarco = {
  readonly titulo: string;
  readonly volverA: string;
  readonly textoDeVolver?: string;
  readonly children: ReactNode;
};

export function MarcoDelRegistro({ titulo, volverA, textoDeVolver = 'Atrás', children }: PropiedadesDelMarco) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-4 pb-10">
      <header className="flex flex-col gap-3">
        <Enlace href={volverA} variante="simple" className="flex h-11 w-fit items-center gap-1.5 rounded-pastilla pr-3 text-[15px] font-medium text-tenue">
          <IconoAtras tamano={20} />
          {textoDeVolver}
        </Enlace>
        <h1 className="m-0 text-[28px] leading-tight font-bold tracking-tight">{titulo}</h1>
      </header>
      {children}
    </main>
  );
}
