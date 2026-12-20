'use client';

import type { ReactNode } from 'react';
import { idAleatorio } from '@/compartido/ids';
import { crearCuenta, deshacer } from '@/funcionalidades/registro/acciones/registrar';
import { ProveedorDelRegistro } from '@/funcionalidades/registro/hooks/acciones-del-registro';
import { corregirMovimiento } from '../acciones/historial';

export function ConAccionesDeCorreccion({ transaccionId, children }: { readonly transaccionId: string; readonly children: ReactNode }) {
  const acciones = {
    registrar: (pedido: unknown, clave: string) => corregirMovimiento(transaccionId, pedido, clave),
    deshacer,
    crearCuenta,
    nuevaClave: () => idAleatorio(),
  };
  return <ProveedorDelRegistro acciones={acciones}>{children}</ProveedorDelRegistro>;
}
