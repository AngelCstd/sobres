import { useReducer } from 'react';
import { avanzarEnvio, envioNuevo } from '../servicios/envio-del-registro';
import type { PedidoDeRegistro } from '../servicios/pedidos-de-registro';
import { useAccionesDelRegistro } from './acciones-del-registro';

export function useEnvioDelRegistro() {
  const acciones = useAccionesDelRegistro();
  const [estado, despachar] = useReducer(avanzarEnvio, undefined, () => envioNuevo(acciones.nuevaClave()));

  return {
    estado,
    guardar: async (pedido: PedidoDeRegistro): Promise<string | null> => {
      if (estado.fase !== 'editando') {
        return null;
      }
      despachar({ tipo: 'enviar' });
      const resultado = await acciones.registrar(pedido, estado.clave);
      despachar({ tipo: 'recibir', resultado });
      return resultado.tipo === 'listo' ? resultado.transaccionId : null;
    },
  };
}
