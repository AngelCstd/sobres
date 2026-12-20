'use client';

import type { ReactNode } from 'react';
import { Alerta } from '../atomos/alerta';
import { Boton } from '../atomos/boton';
import { IconoAlerta } from '../atomos/iconos';
import { HojaInferior } from './hoja-inferior';

type PropiedadesDeConfirmacion = {
  readonly titulo: string;
  readonly children: ReactNode;
  readonly confirmar: string;
  readonly cancelar?: string;
  readonly ocupado?: boolean;
  readonly error?: string | null;
  readonly alConfirmar: () => void;
  readonly alCerrar: () => void;
};

export function HojaDeConfirmacion({ titulo, children, confirmar, cancelar = 'No, dejarlo así', ocupado = false, error = null, alConfirmar, alCerrar }: PropiedadesDeConfirmacion) {
  return (
    <HojaInferior titulo={titulo} alCerrar={alCerrar}>
      <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-pastilla bg-peligro-suave text-peligro-texto">
        <IconoAlerta tamano={22} />
      </span>
      <p className="m-0 text-[15px] leading-relaxed text-tenue">{children}</p>
      {error === null ? null : <Alerta>{error}</Alerta>}
      <Boton variante="peligro-lleno" disabled={ocupado} aria-busy={ocupado || undefined} onClick={alConfirmar}>
        {ocupado ? 'Un momento…' : confirmar}
      </Boton>
      <Boton variante="fantasma" onClick={alCerrar}>
        {cancelar}
      </Boton>
    </HojaInferior>
  );
}
