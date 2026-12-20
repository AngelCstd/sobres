'use client';

import { createContext, type ReactNode, use } from 'react';
import type { ResultadoDelRegistro } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import type { PaginaDelHistorial } from '../servicios/leer-historial';
import type { Filtro } from '../servicios/pantalla-del-historial';

export type AccionesDelHistorial = {
  readonly cargarMas: (filtro: Filtro, cursor: string) => Promise<{ readonly tipo: 'listo'; readonly pagina: PaginaDelHistorial } | { readonly tipo: 'error'; readonly mensaje: string }>;
  readonly corregir: (transaccionId: string, pedido: unknown, clave: string) => Promise<ResultadoDelRegistro>;
  readonly deshacerSobres?: (grupoId: string) => Promise<{ readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string }>;
};

const Contexto = createContext<AccionesDelHistorial | null>(null);

export function ProveedorDelHistorial({ acciones, children }: { readonly acciones: AccionesDelHistorial; readonly children: ReactNode }) {
  return <Contexto value={acciones}>{children}</Contexto>;
}

export class SinProveedorDelHistorial extends Error {
  constructor() {
    super('useAccionesDelHistorial se usó fuera de <ProveedorDelHistorial>. Monta <ConAccionesDelHistorial> en el layout de historial.');
  }
}

export function useAccionesDelHistorial(): AccionesDelHistorial {
  const acciones = use(Contexto);
  if (acciones === null) {
    throw new SinProveedorDelHistorial();
  }
  return acciones;
}
