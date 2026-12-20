'use client';

import { createContext, type ReactNode, use } from 'react';
import type { ResultadoDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import type { CambiosDeSobreEnviados, SobreEnviado } from '../esquemas/sobre-nuevo';
import type { ResultadoDeCrearSobre, ResultadoDeGuardarSobre } from '../servicios/guardar-sobres';

export type EdicionDeSobres = {
  readonly crear: (sobre: SobreEnviado) => Promise<ResultadoDeCrearSobre>;
  readonly guardar: (sobreId: string, cambios: CambiosDeSobreEnviados) => Promise<ResultadoDeGuardarSobre>;
  readonly eliminar: (sobreId: string) => Promise<ResultadoDeBaja>;
  readonly archivar: (sobreId: string) => Promise<ResultadoDeBaja>;
};

const Contexto = createContext<EdicionDeSobres | null>(null);

export function ProveedorDeEdicionDeSobres({ acciones, children }: { readonly acciones: EdicionDeSobres; readonly children: ReactNode }) {
  return <Contexto value={acciones}>{children}</Contexto>;
}

export class SinProveedorDeEdicionDeSobres extends Error {
  constructor() {
    super('useEdicionDeSobres se usó fuera de <ProveedorDeEdicionDeSobres>. Móntalo con <ConEdicionDeSobres> en el layout.');
  }
}

export function useEdicionDeSobres(): EdicionDeSobres {
  const acciones = use(Contexto);
  if (acciones === null) {
    throw new SinProveedorDeEdicionDeSobres();
  }
  return acciones;
}
