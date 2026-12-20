'use client';

import type { ReactNode } from 'react';
import { archivarMiSobre, crearMiSobre, eliminarMiSobre, guardarMiSobre } from '../acciones/edicion-de-sobres';
import { ProveedorDeEdicionDeSobres } from '../hooks/edicion-de-sobres';

const ACCIONES = { crear: crearMiSobre, guardar: guardarMiSobre, eliminar: eliminarMiSobre, archivar: archivarMiSobre };

export function ConEdicionDeSobres({ children }: { readonly children: ReactNode }) {
  return <ProveedorDeEdicionDeSobres acciones={ACCIONES}>{children}</ProveedorDeEdicionDeSobres>;
}
