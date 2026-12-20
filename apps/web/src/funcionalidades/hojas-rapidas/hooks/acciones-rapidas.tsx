'use client';

import { createContext, type ReactNode, use } from 'react';
import type { PedidoRapido } from '../servicios/hojas-rapidas';

type Resultado = { readonly tipo: 'listo'; readonly transaccionId: string | null; readonly grupoId?: string | null } | { readonly tipo: 'error'; readonly mensaje: string };

export type AccionesRapidas = {
  readonly registrar: (pedido: PedidoRapido, clave: string) => Promise<Resultado>;
  readonly nuevaClave: () => string;
};

const Contexto = createContext<AccionesRapidas | null>(null);

export function ProveedorDeHojasRapidas({ acciones, children }: { readonly acciones: AccionesRapidas; readonly children: ReactNode }) {
  return <Contexto value={acciones}>{children}</Contexto>;
}

export class SinProveedorDeHojasRapidas extends Error {
  constructor() {
    super('useAccionesRapidas se usó fuera de <ProveedorDeHojasRapidas>. Monta <ConHojasRapidas> en el layout de cuentas.');
  }
}

export function useAccionesRapidas(): AccionesRapidas {
  const acciones = use(Contexto);
  if (acciones === null) {
    throw new SinProveedorDeHojasRapidas();
  }
  return acciones;
}
