import { unstable_cache, updateTag } from 'next/cache';
import { cache } from 'react';
import { z } from 'zod';
import { leerEntorno } from '@/lib/entorno';
import type { EnviarALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { conCache, type Guardar, SEGUNDOS_EN_CACHE } from './con-cache';

const errorDeLaApi = z.object({ codigo: z.string().optional(), mensaje: z.string().optional() });

export type SesionParaLaApi = { readonly token: string; readonly usuarioId: string };

async function leerCuerpo(respuesta: Response): Promise<unknown> {
  const texto = await respuesta.text();
  if (texto === '') {
    return null;
  }
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return null;
  }
}

export function clienteSinCache(token: string): EnviarALaApi {
  const { apiUrl } = leerEntorno();
  return async ({ metodo, ruta, cuerpo, clave }): Promise<RespuestaDeApi> => {
    try {
      const respuesta = await fetch(`${apiUrl}${ruta}`, {
        method: metodo,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(clave === undefined ? {} : { 'Idempotency-Key': clave }),
        },
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
        cache: 'no-store',
      });
      const datos = await leerCuerpo(respuesta);
      if (respuesta.ok) {
        return { ok: true, datos };
      }
      const error = errorDeLaApi.safeParse(datos);
      return { ok: false, codigo: error.data?.codigo ?? null, mensaje: error.data?.mensaje ?? null };
    } catch {
      return { ok: false, codigo: 'SIN_CONEXION', mensaje: null };
    }
  };
}

const leerUnaVezPorRender = cache((token: string, usuarioId: string, ruta: string): Promise<RespuestaDeApi> => clienteSinCache(token)({ metodo: 'GET', ruta }));

const guardarEnNext: Guardar = (leer, clave, etiquetas) => unstable_cache(leer, [...clave], { tags: [...etiquetas], revalidate: SEGUNDOS_EN_CACHE })();

function invalidarEnNext(etiqueta: string): void {
  try {
    updateTag(etiqueta);
  } catch {
    return;
  }
}

export function clienteDeLaApi(sesion: SesionParaLaApi): EnviarALaApi {
  const sinCache = clienteSinCache(sesion.token);
  const directo: EnviarALaApi = (pedido) => (pedido.metodo === 'GET' ? leerUnaVezPorRender(sesion.token, sesion.usuarioId, pedido.ruta) : sinCache(pedido));
  return conCache(directo, sesion.usuarioId, guardarEnNext, invalidarEnNext);
}
