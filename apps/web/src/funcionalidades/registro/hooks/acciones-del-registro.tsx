'use client';

import { createContext, type ReactNode, use } from 'react';
import type { CategoriaEnviada } from '@/funcionalidades/categorias/esquemas/categorias';
import type { ResultadoDeCategoria } from '@/funcionalidades/categorias/servicios/categorias';
import type { ResultadoDelRegistro } from '../servicios/resultado-del-registro';

export type AccionesDelRegistro = {
  readonly registrar: (pedido: unknown, clave: string) => Promise<ResultadoDelRegistro>;
  readonly deshacer: (transaccionId: string) => Promise<{ readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string }>;
  readonly crearCuenta: (
    nombre: string,
    tipo: 'persona' | 'ingreso',
  ) => Promise<{ readonly tipo: 'listo'; readonly id: string } | { readonly tipo: 'error'; readonly mensaje: string }>;
  readonly nuevaClave: () => string;
  readonly crearCategoria?: (categoria: CategoriaEnviada) => Promise<ResultadoDeCategoria>;
};

const Contexto = createContext<AccionesDelRegistro | null>(null);

export function ProveedorDelRegistro({ acciones, children }: { readonly acciones: AccionesDelRegistro; readonly children: ReactNode }) {
  return <Contexto value={acciones}>{children}</Contexto>;
}

export class SinProveedorDelRegistro extends Error {
  constructor() {
    super('useAccionesDelRegistro se usó fuera de <ProveedorDelRegistro>. Móntalo en app/(app)/registrar/layout.tsx.');
  }
}

export function useAccionesDelRegistro(): AccionesDelRegistro {
  const acciones = use(Contexto);
  if (acciones === null) {
    throw new SinProveedorDelRegistro();
  }
  return acciones;
}
