import { useState } from 'react';
import { useAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import type { PedidoRapido } from '../servicios/hojas-rapidas';
import { useAccionesRapidas } from './acciones-rapidas';

export function useEnvioRapido(alTerminar: () => void) {
  const acciones = useAccionesRapidas();
  const { avisar } = useAvisoDeListo();
  const [clave] = useState(() => acciones.nuevaClave());
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return {
    enviando,
    error,
    enviar: (pedido: PedidoRapido, texto: string) => {
      if (enviando) {
        return;
      }
      setEnviando(true);
      setError(null);
      void acciones.registrar(pedido, clave).then((resultado) => {
        setEnviando(false);
        if (resultado.tipo === 'error') {
          setError(resultado.mensaje);
          return;
        }
        avisar(texto, resultado.transaccionId, resultado.grupoId);
        alTerminar();
      });
    },
  };
}
