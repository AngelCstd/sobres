'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { mensajeDelError } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { MENSAJES_DE_EDICION } from '../servicios/editar-periodo';

const esquemaDelCuerpo = z.strictObject({ nombre: z.string().min(1).max(60).optional(), termina: z.string().optional() });

export type ResultadoDeEditarPeriodo = { readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string };

export async function editarMiPeriodo(periodoId: string, cuerpo: unknown): Promise<ResultadoDeEditarPeriodo> {
  const leido = esquemaDelCuerpo.safeParse(cuerpo);
  if (!leido.success) {
    return { tipo: 'error', mensaje: mensajeDelError('DATOS_INVALIDOS', null) };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.' };
  }
  const respuesta = await clienteDeLaApi(sesion.token)({ metodo: 'PATCH', ruta: `/periodos/${encodeURIComponent(periodoId)}`, cuerpo: leido.data });
  if (!respuesta.ok) {
    const conocido = respuesta.codigo === null ? undefined : MENSAJES_DE_EDICION[respuesta.codigo];
    return { tipo: 'error', mensaje: conocido ?? mensajeDelError(respuesta.codigo, respuesta.mensaje) };
  }
  revalidatePath('/', 'layout');
  return { tipo: 'listo' };
}
