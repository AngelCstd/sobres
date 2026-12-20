'use client';

import type { ReactNode } from 'react';
import { idAleatorio } from '@/compartido/ids';
import { archivarMiCuenta, crearMiCuenta, eliminarMiCuenta, guardarMiCuenta, reactivarMiCuenta } from '../acciones/cuentas';
import { ProveedorDeCuentas } from '../hooks/acciones-de-cuentas';

const ACCIONES = { crear: crearMiCuenta, guardar: guardarMiCuenta, eliminar: eliminarMiCuenta, archivar: archivarMiCuenta, reactivar: reactivarMiCuenta, nuevaClave: () => idAleatorio() };

export function ConAccionesDeCuentas({ children }: { readonly children: ReactNode }) {
  return <ProveedorDeCuentas acciones={ACCIONES}>{children}</ProveedorDeCuentas>;
}
