import { useReducer } from 'react';
import type { SobreLeido } from '../esquemas/sobres';
import { avanzarReparto, repartoNuevo } from '../servicios/reparto';

export function useReparto(sobres: readonly SobreLeido[]) {
  const [reparto, despachar] = useReducer(avanzarReparto, sobres, repartoNuevo);
  return {
    reparto,
    escribir: (sobreId: string, texto: string) => {
      despachar({ tipo: 'escribir', sobreId, texto });
    },
    llenarEnOrden: () => {
      despachar({ tipo: 'llenarEnOrden' });
    },
  };
}
