'use client';

import type { ReactNode } from 'react';
import { idAleatorio } from '@/compartido/ids';
import { asignar, mover } from '../acciones/sobres';
import { ProveedorDeSobres } from '../hooks/acciones-de-sobres';

const ACCIONES = { asignar, mover, nuevaClave: () => idAleatorio() };

export function ConAccionesDeSobres({ children }: { readonly children: ReactNode }) {
  return <ProveedorDeSobres acciones={ACCIONES}>{children}</ProveedorDeSobres>;
}
