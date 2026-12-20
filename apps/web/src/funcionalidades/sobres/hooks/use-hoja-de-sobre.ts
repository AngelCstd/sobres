import { useState } from 'react';
import { useAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';

export type HojaDeSobre = 'agregar' | 'mover' | null;

export function useHojaDeSobre(inicial: HojaDeSobre = null) {
  const [hoja, setHoja] = useState<HojaDeSobre>(inicial);
  const { avisar } = useAvisoDeListo();
  return {
    hoja,
    abrir: setHoja,
    terminar: (texto: string | null, grupoId: string | null = null) => {
      setHoja(null);
      if (texto !== null) {
        avisar(texto, null, grupoId);
      }
    },
  };
}
