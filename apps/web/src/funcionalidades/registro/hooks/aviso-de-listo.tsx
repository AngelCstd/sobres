'use client';

import { createContext, type ReactNode, use, useCallback, useReducer } from 'react';
import { type AvisoDeListo, avanzarAviso } from '../servicios/aviso-de-listo';

type Deshacer = (id: string) => Promise<{ readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string }>;

type ValorDelAviso = {
  readonly aviso: AvisoDeListo | null;
  readonly avisar: (texto: string, transaccionId: string | null, grupoId?: string | null) => void;
  readonly deshacer: () => void;
  readonly cerrar: () => void;
};

const Contexto = createContext<ValorDelAviso | null>(null);

export function ProveedorDelAvisoDeListo({ deshacer, deshacerSobres, children }: { readonly deshacer: Deshacer; readonly deshacerSobres?: Deshacer; readonly children: ReactNode }) {
  const [aviso, despachar] = useReducer(avanzarAviso, null);
  const cerrar = useCallback(() => {
    despachar({ tipo: 'cerrar' });
  }, []);
  const valor: ValorDelAviso = {
    aviso,
    avisar: (texto, transaccionId, grupoId) => {
      despachar({ tipo: 'mostrar', texto, transaccionId, ...(grupoId === null || grupoId === undefined || deshacerSobres === undefined ? {} : { grupoId }) });
    },
    deshacer: () => {
      if (aviso?.fase !== 'visible') {
        return;
      }
      const hacer = aviso.transaccionId !== null ? deshacer(aviso.transaccionId) : aviso.grupoId !== undefined && deshacerSobres !== undefined ? deshacerSobres(aviso.grupoId) : null;
      if (hacer === null) {
        return;
      }
      despachar({ tipo: 'deshacer' });
      void hacer.then((resultado) => {
        despachar({ tipo: 'deshecho', error: resultado.tipo === 'listo' ? null : resultado.mensaje });
      });
    },
    cerrar,
  };
  return <Contexto value={valor}>{children}</Contexto>;
}

export class SinProveedorDelAvisoDeListo extends Error {
  constructor() {
    super('useAvisoDeListo se usó fuera de <ProveedorDelAvisoDeListo>. Móntalo en app/(app)/layout.tsx.');
  }
}

export function useAvisoDeListo(): ValorDelAviso {
  const valor = use(Contexto);
  if (valor === null) {
    throw new SinProveedorDelAvisoDeListo();
  }
  return valor;
}
