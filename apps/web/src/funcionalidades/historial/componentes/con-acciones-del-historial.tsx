'use client';

import type { ReactNode } from 'react';
import { deshacerMovimientoDeSobres } from '@/funcionalidades/sobres/acciones/sobres';
import { cargarMasMovimientos, corregirMovimiento } from '../acciones/historial';
import { ProveedorDelHistorial } from '../hooks/acciones-del-historial';

const ACCIONES = {
  cargarMas: cargarMasMovimientos,
  corregir: corregirMovimiento,
  deshacerSobres: deshacerMovimientoDeSobres,
};

export function ConAccionesDelHistorial({ children }: { readonly children: ReactNode }) {
  return <ProveedorDelHistorial acciones={ACCIONES}>{children}</ProveedorDelHistorial>;
}
