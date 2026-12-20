'use client';

import type { ReactNode } from 'react';
import { idAleatorio } from '@/compartido/ids';
import { crearMiCategoria } from '@/funcionalidades/categorias/acciones/categorias';
import { crearCuenta, deshacer, registrar } from '../acciones/registrar';
import { ProveedorDelRegistro } from '../hooks/acciones-del-registro';

const ACCIONES = { registrar, deshacer, crearCuenta, crearCategoria: crearMiCategoria, nuevaClave: () => idAleatorio() };

export function ConAccionesReales({ children }: { readonly children: ReactNode }) {
  return <ProveedorDelRegistro acciones={ACCIONES}>{children}</ProveedorDelRegistro>;
}
