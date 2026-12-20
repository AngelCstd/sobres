'use client';

import { createContext, type ReactNode, use } from 'react';

export interface Sesion {
  readonly usuarioId: string;
  readonly correo: string;
  readonly nombre?: string | null;
}

const ContextoDeSesion = createContext<Sesion | null>(null);

type PropiedadesDelProveedor = {
  readonly sesion: Sesion;
  readonly children: ReactNode;
};

export function ProveedorDeSesion({ sesion, children }: PropiedadesDelProveedor) {
  return <ContextoDeSesion value={sesion}>{children}</ContextoDeSesion>;
}

export class SinProveedorDeSesion extends Error {
  constructor() {
    super('useSesion se usó fuera de <ProveedorDeSesion>. Móntalo en app/(app)/layout.tsx.');
  }
}

export function useSesion(): Sesion {
  const sesion = use(ContextoDeSesion);
  if (sesion === null) {
    throw new SinProveedorDeSesion();
  }
  return sesion;
}
