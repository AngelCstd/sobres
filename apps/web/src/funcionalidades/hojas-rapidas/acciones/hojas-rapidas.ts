'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { mensajeDelError } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { esquemaDeRespuestaRapida, TIPOS_RAPIDOS } from '../esquemas/hojas-rapidas';
import { rutaRapida } from '../servicios/hojas-rapidas';

const SESION_CERRADA = 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.';

const esquemaDelPedido = z.object({ tipo: z.enum(TIPOS_RAPIDOS), cuerpo: z.record(z.string(), z.unknown()), cuentaId: z.string().optional() });

export type ResultadoRapido = { readonly tipo: 'listo'; readonly transaccionId: string | null; readonly grupoId?: string | null } | { readonly tipo: 'error'; readonly mensaje: string };

export async function registrarRapido(pedido: unknown, clave: string): Promise<ResultadoRapido> {
  const leido = esquemaDelPedido.safeParse(pedido);
  const ruta = leido.success ? rutaRapida(leido.data) : null;
  if (!leido.success || ruta === null) {
    return { tipo: 'error', mensaje: mensajeDelError('DATOS_INVALIDOS', null) };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const respuesta = await clienteDeLaApi(sesion.token)({ metodo: 'POST', ruta, cuerpo: leido.data.cuerpo, clave });
  if (!respuesta.ok) {
    return { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje) };
  }
  revalidatePath('/', 'layout');
  const datos = esquemaDeRespuestaRapida.safeParse(respuesta.datos);
  return { tipo: 'listo', transaccionId: datos.success ? (datos.data.transaccionId ?? null) : null, grupoId: datos.success ? (datos.data.grupoId ?? null) : null };
}
