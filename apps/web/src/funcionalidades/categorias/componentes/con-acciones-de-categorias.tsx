'use client';

import type { ReactNode } from 'react';
import { archivarMiCategoria, crearMiCategoria, eliminarMiCategoria, guardarMiCategoria } from '../acciones/categorias';
import { ProveedorDeCategorias } from '../hooks/acciones-de-categorias';

const ACCIONES = { crear: crearMiCategoria, guardar: guardarMiCategoria, eliminar: eliminarMiCategoria, archivar: archivarMiCategoria };

export function ConAccionesDeCategorias({ children }: { readonly children: ReactNode }) {
  return <ProveedorDeCategorias acciones={ACCIONES}>{children}</ProveedorDeCategorias>;
}
