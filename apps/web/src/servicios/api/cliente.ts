import { z } from 'zod';
import { leerEntorno } from '@/lib/entorno';
import type { EnviarALaApi, RespuestaDeApi } from '@/compartido/api/contrato';

const errorDeLaApi = z.object({ codigo: z.string().optional(), mensaje: z.string().optional() });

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

export function clienteDeLaApi(token: string): EnviarALaApi {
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
