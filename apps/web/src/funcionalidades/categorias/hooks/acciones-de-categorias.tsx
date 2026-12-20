'use client';

import { createContext, type ReactNode, use } from 'react';
import type { ResultadoDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import type { CategoriaEnviada } from '../esquemas/categorias';
import type { ResultadoDeCategoria } from '../servicios/categorias';

export type AccionesDeCategorias = {
  readonly crear: (categoria: CategoriaEnviada) => Promise<ResultadoDeCategoria>;
  readonly guardar: (categoriaId: string, categoria: CategoriaEnviada) => Promise<ResultadoDeCategoria>;
  readonly eliminar: (categoriaId: string) => Promise<ResultadoDeBaja>;
  readonly archivar: (categoriaId: string) => Promise<ResultadoDeBaja>;
};

const Contexto = createContext<AccionesDeCategorias | null>(null);

export function ProveedorDeCategorias({ acciones, children }: { readonly acciones: AccionesDeCategorias; readonly children: ReactNode }) {
  return <Contexto value={acciones}>{children}</Contexto>;
}

export class SinProveedorDeCategorias extends Error {
  constructor() {
    super('useAccionesDeCategorias se usó fuera de <ProveedorDeCategorias>. Móntalo con <ConAccionesDeCategorias> en el layout.');
  }
}

export function useAccionesDeCategorias(): AccionesDeCategorias {
  const acciones = use(Contexto);
  if (acciones === null) {
    throw new SinProveedorDeCategorias();
  }
  return acciones;
}
