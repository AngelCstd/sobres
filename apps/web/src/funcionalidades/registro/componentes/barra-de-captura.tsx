'use client';

import type { ReactNode } from 'react';
import { BotonRedondo } from '@/compartido/ui/atomos/boton-redondo';
import { IconoCerrar } from '@/compartido/ui/atomos/iconos';
import { useVolver } from '../hooks/use-volver';

export function BarraDeCaptura({ titulo, accesorio }: { readonly titulo: string; readonly accesorio?: ReactNode }) {
  const volver = useVolver();
  return (
    <header className="flex h-11 items-center gap-3">
      <BotonRedondo etiqueta="Cerrar" onClick={volver}>
        <IconoCerrar tamano={18} />
      </BotonRedondo>
      <h1 className="m-0 flex-1 text-center text-[15px] font-semibold">{titulo}</h1>
      {accesorio ?? <span aria-hidden="true" className="w-11" />}
    </header>
  );
}
