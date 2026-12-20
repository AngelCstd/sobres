'use client';

import type { ReactNode } from 'react';
import { deshacerMovimientoDeSobres } from '@/funcionalidades/sobres/acciones/sobres';
import { deshacer } from '../acciones/registrar';
import { ProveedorDelAvisoDeListo } from '../hooks/aviso-de-listo';

export function ConAvisoDeListo({ children }: { readonly children: ReactNode }) {
  return <ProveedorDelAvisoDeListo deshacer={deshacer} deshacerSobres={deshacerMovimientoDeSobres}>{children}</ProveedorDelAvisoDeListo>;
}
