'use client';

import type { ReactNode } from 'react';
import { BarraDeProgreso } from '../atomos/barra-de-progreso';
import { BotonRedondo } from '../atomos/boton-redondo';
import { IconoAtras } from '../atomos/iconos';
import { MensajeGuia } from '../moleculas/mensaje-guia';
import { useAccesorioDelPaso } from './accesorio-del-paso';

type PropiedadesDePlantilla = {
  readonly guia: ReactNode;
  readonly titulo: string;
  readonly explicacion?: ReactNode;
  readonly progreso?: { readonly actual: number; readonly total: number };
  readonly alRegresar?: () => void;
  readonly pie: ReactNode;
  readonly children: ReactNode;
};

export function PlantillaDePaso({ guia, titulo, explicacion, progreso, alRegresar, pie, children }: PropiedadesDePlantilla) {
  const accesorio = useAccesorioDelPaso();
  return (
    <main className="flex min-h-dvh flex-col px-6 pt-5 pb-8">
      <header className="flex h-11 items-center gap-4">
        {alRegresar !== undefined && (
          <BotonRedondo etiqueta="Regresar" onClick={alRegresar}>
            <IconoAtras />
          </BotonRedondo>
        )}
        {progreso !== undefined && <BarraDeProgreso actual={progreso.actual} total={progreso.total} etiqueta="Avance del tutorial" />}
        {accesorio === null ? null : <div className="ml-auto shrink-0">{accesorio}</div>}
      </header>
      <div className="mt-6 flex flex-col gap-4">
        <MensajeGuia>{guia}</MensajeGuia>
        <h1 className="m-0 text-[30px] leading-tight font-bold tracking-tight">{titulo}</h1>
        {explicacion !== undefined && <p className="m-0 text-[15px] leading-relaxed text-tenue">{explicacion}</p>}
      </div>
      <div className="mt-6 flex flex-1 flex-col gap-3.5">{children}</div>
      <footer className="mt-6 flex flex-col gap-3">{pie}</footer>
    </main>
  );
}
