'use client';

import { createContext, type ReactNode, use } from 'react';

const Contexto = createContext<ReactNode>(null);

export function ProveedorDelAccesorioDelPaso({ accesorio, children }: { readonly accesorio: ReactNode; readonly children: ReactNode }) {
  return <Contexto value={accesorio}>{children}</Contexto>;
}

export function useAccesorioDelPaso(): ReactNode {
  return use(Contexto);
}
