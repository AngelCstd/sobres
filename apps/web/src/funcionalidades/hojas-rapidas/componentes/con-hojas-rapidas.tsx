'use client';

import type { ReactNode } from 'react';
import { idAleatorio } from '@/compartido/ids';
import { registrarRapido } from '../acciones/hojas-rapidas';
import { ProveedorDeHojasRapidas } from '../hooks/acciones-rapidas';

const ACCIONES = { registrar: registrarRapido, nuevaClave: () => idAleatorio() };

export function ConHojasRapidas({ children }: { readonly children: ReactNode }) {
  return <ProveedorDeHojasRapidas acciones={ACCIONES}>{children}</ProveedorDeHojasRapidas>;
}
