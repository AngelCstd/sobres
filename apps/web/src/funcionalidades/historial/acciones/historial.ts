'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { mensajeDelError, resultadoDelRegistro, type ResultadoDelRegistro } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { TIPOS_DE_FILTRO } from '../esquemas/historial';
import { cuerpoDeLaCorreccion } from '../servicios/correccion';
import { leerPaginaDelHistorial, type PaginaDelHistorial } from '../servicios/leer-historial';

const SESION_CERRADA = 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.';

const esquemaDelFiltro = z.object({
  tipo: z.enum(TIPOS_DE_FILTRO).nullable(),
  buscar: z.string().max(100),
});

export type ResultadoDeLaPagina = { readonly tipo: 'listo'; readonly pagina: PaginaDelHistorial } | { readonly tipo: 'error'; readonly mensaje: string };

export async function cargarMasMovimientos(filtro: unknown, cursor: string): Promise<ResultadoDeLaPagina> {
  const leido = esquemaDelFiltro.safeParse(filtro);
  if (!leido.success) {
    return { tipo: 'error', mensaje: mensajeDelError('DATOS_INVALIDOS', null) };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const lectura = await leerPaginaDelHistorial(clienteDeLaApi(sesion.token), leido.data, cursor);
  return lectura.tipo === 'listo' ? { tipo: 'listo', pagina: lectura.datos } : { tipo: 'error', mensaje: mensajeDelError(null, null) };
}

const esquemaDelPedido = z.object({
  tipo: z.string(),
  cuerpo: z.record(z.string(), z.unknown()),
});

export async function corregirMovimiento(transaccionId: string, pedido: unknown, clave: string): Promise<ResultadoDelRegistro> {
  const leido = esquemaDelPedido.safeParse(pedido);
  const cuerpo = leido.success ? cuerpoDeLaCorreccion(leido.data) : null;
  if (cuerpo === null) {
    return {
      tipo: 'error',
      mensaje: mensajeDelError(leido.success ? 'CORRECCION_DE_OTRO_TIPO' : 'DATOS_INVALIDOS', null),
    };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const enviar = clienteDeLaApi(sesion.token);
  const resultado = resultadoDelRegistro(
    await enviar({
      metodo: 'POST',
      ruta: `/transacciones/${encodeURIComponent(transaccionId)}/correccion`,
      cuerpo,
      clave,
    }),
  );
  if (resultado.tipo === 'listo') {
    revalidatePath('/', 'layout');
  }
  return resultado;
}
