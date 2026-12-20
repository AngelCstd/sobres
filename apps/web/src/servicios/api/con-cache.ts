import type { EnviarALaApi, PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { etiquetasAfectadas, etiquetasDeLectura } from './etiquetas';

export const SEGUNDOS_EN_CACHE = 60;

export type Guardar = (leer: () => Promise<RespuestaDeApi>, clave: readonly string[], etiquetas: readonly string[]) => Promise<RespuestaDeApi>;

export type Invalidar = (etiqueta: string) => void;

export class RespuestaQueNoSeGuarda extends Error {
  readonly respuesta: RespuestaDeApi;

  constructor(respuesta: RespuestaDeApi) {
    super(respuesta.ok ? 'ok' : (respuesta.codigo ?? 'error'));
    this.respuesta = respuesta;
  }
}

async function leerSoloSiSalioBien(leer: () => Promise<RespuestaDeApi>): Promise<RespuestaDeApi> {
  const respuesta = await leer();
  if (!respuesta.ok) {
    throw new RespuestaQueNoSeGuarda(respuesta);
  }
  return respuesta;
}

export function claveDeLectura(usuarioId: string, ruta: string): readonly string[] {
  return ['api', usuarioId, ruta];
}

export function conCache(enviar: EnviarALaApi, usuarioId: string, guardar: Guardar, invalidar: Invalidar): EnviarALaApi {
  return async (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
    if (pedido.metodo === 'GET') {
      try {
        return await guardar(() => leerSoloSiSalioBien(() => enviar(pedido)), claveDeLectura(usuarioId, pedido.ruta), etiquetasDeLectura(usuarioId, pedido.ruta));
      } catch (error) {
        if (error instanceof RespuestaQueNoSeGuarda) {
          return error.respuesta;
        }
        return { ok: false, codigo: 'SIN_CONEXION', mensaje: null };
      }
    }
    const respuesta = await enviar(pedido);
    if (respuesta.ok) {
      etiquetasAfectadas(usuarioId, pedido.ruta).forEach(invalidar);
    }
    return respuesta;
  };
}
