'use client';

import { createContext, type ReactNode, use } from 'react';
import type { CambiosEnviados, CuentaEnviada } from '../esquemas/cuenta-enviada';
import type { ResultadoDeCrear, ResultadoDeEliminar, ResultadoDeGuardar } from '../servicios/guardar-cuentas';

export type AccionesDeCuentas = {
  readonly crear: (cuenta: CuentaEnviada, clave: string) => Promise<ResultadoDeCrear>;
  readonly guardar: (cuentaId: string, cambios: CambiosEnviados) => Promise<ResultadoDeGuardar>;
  readonly eliminar: (cuentaId: string) => Promise<ResultadoDeEliminar>;
  readonly archivar: (cuentaId: string) => Promise<ResultadoDeGuardar>;
  readonly reactivar: (cuentaId: string) => Promise<ResultadoDeGuardar>;
  readonly nuevaClave: () => string;
};

const Contexto = createContext<AccionesDeCuentas | null>(null);

export function ProveedorDeCuentas({ acciones, children }: { readonly acciones: AccionesDeCuentas; readonly children: ReactNode }) {
  return <Contexto value={acciones}>{children}</Contexto>;
}

export class SinProveedorDeCuentas extends Error {
  constructor() {
    super('useAccionesDeCuentas se usó fuera de <ProveedorDeCuentas>. Móntalo con <ConAccionesDeCuentas> en la página.');
  }
}

export function useAccionesDeCuentas(): AccionesDeCuentas {
  const acciones = use(Contexto);
  if (acciones === null) {
    throw new SinProveedorDeCuentas();
  }
  return acciones;
}
