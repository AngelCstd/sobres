import { useEffect } from 'react';

export const SEGUNDOS_DEL_AVISO = 6;

export function useCerrarSolo(activo: boolean, cerrar: () => void, clave: string) {
  useEffect(() => {
    if (!activo) {
      return;
    }
    const temporizador = setTimeout(cerrar, SEGUNDOS_DEL_AVISO * 1000);
    return () => {
      clearTimeout(temporizador);
    };
  }, [activo, cerrar, clave]);
}
