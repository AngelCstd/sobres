'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { mensajeDelError } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { DECISIONES, esquemaDelCierreHecho } from '../esquemas/periodos';
import { MENSAJES_DEL_CIERRE } from '../servicios/cierre';

const esquemaDelCuerpo = z.object({
  decisiones: z.record(z.string(), z.enum(DECISIONES)),
  siguiente: z.object({ termina: z.string(), nombre: z.string().optional() }),
});

export type ResultadoDelCierre = { readonly tipo: 'listo'; readonly siguienteId: string } | { readonly tipo: 'error'; readonly mensaje: string; readonly paso: number | null };

export async function cerrarMiPeriodo(periodoId: string, cuerpo: unknown, clave: string): Promise<ResultadoDelCierre> {
  const leido = esquemaDelCuerpo.safeParse(cuerpo);
  if (!leido.success) {
    return { tipo: 'error', mensaje: mensajeDelError('DATOS_INVALIDOS', null), paso: null };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.', paso: null };
  }
  const respuesta = await clienteDeLaApi(sesion.token)({ metodo: 'POST', ruta: `/periodos/${encodeURIComponent(periodoId)}/cierre`, cuerpo: leido.data, clave });
  if (!respuesta.ok) {
    const conocido = respuesta.codigo === null ? undefined : MENSAJES_DEL_CIERRE[respuesta.codigo];
    return conocido === undefined ? { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje), paso: null } : { tipo: 'error', ...conocido };
  }
  revalidatePath('/', 'layout');
  const hecho = esquemaDelCierreHecho.safeParse(respuesta.datos);
  return { tipo: 'listo', siguienteId: hecho.success ? hecho.data.siguientePeriodo.id : '' };
}
