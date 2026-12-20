'use client';

import { createContext, type ReactNode, use } from 'react';
import type { ResultadoDeSobres } from '../servicios/resultado-de-sobres';

export type AccionesDeSobres = {
  readonly asignar: (asignaciones: readonly { readonly sobreId: string; readonly montoCentavos: string }[], clave: string) => Promise<ResultadoDeSobres>;
  readonly mover: (movimiento: { readonly origenId: string; readonly destinoId: string; readonly montoCentavos: string }, clave: string) => Promise<ResultadoDeSobres>;
  readonly nuevaClave: () => string;
};

const Contexto = createContext<AccionesDeSobres | null>(null);

export function ProveedorDeSobres({ acciones, children }: { readonly acciones: AccionesDeSobres; readonly children: ReactNode }) {
  return <Contexto value={acciones}>{children}</Contexto>;
}

export class SinProveedorDeSobres extends Error {
  constructor() {
    super('useAccionesDeSobres se usó fuera de <ProveedorDeSobres>. Móntalo en el layout de sobres o de repartir.');
  }
}

export function useAccionesDeSobres(): AccionesDeSobres {
  const acciones = use(Contexto);
  if (acciones === null) {
    throw new SinProveedorDeSobres();
  }
  return acciones;
}
