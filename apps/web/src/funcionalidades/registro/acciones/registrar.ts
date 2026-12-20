'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { esquemaDeCuentaCreada } from '../esquemas/catalogo';
import { RUTA_DEL_REGISTRO, TIPOS_DE_REGISTRO } from '../servicios/pedidos-de-registro';
import { mensajeDelError, resultadoDelRegistro, type ResultadoDelRegistro } from '../servicios/resultado-del-registro';

const SESION_CERRADA = 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.';

const esquemaDelPedido = z.object({ tipo: z.enum(TIPOS_DE_REGISTRO), cuerpo: z.record(z.string(), z.unknown()) });

export async function registrar(pedido: unknown, clave: string): Promise<ResultadoDelRegistro> {
  const leido = esquemaDelPedido.safeParse(pedido);
  if (!leido.success) {
    return { tipo: 'error', mensaje: mensajeDelError('DATOS_INVALIDOS', null) };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const enviar = clienteDeLaApi(sesion.token);
  const resultado = resultadoDelRegistro(await enviar({ metodo: 'POST', ruta: RUTA_DEL_REGISTRO[leido.data.tipo], cuerpo: leido.data.cuerpo, clave }));
  if (resultado.tipo === 'listo') {
    revalidatePath('/', 'layout');
  }
  return resultado;
}

export type ResultadoDeDeshacer = { readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string };

export async function deshacer(transaccionId: string): Promise<ResultadoDeDeshacer> {
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const enviar = clienteDeLaApi(sesion.token);
  const respuesta = await enviar({
    metodo: 'POST',
    ruta: `/transacciones/${encodeURIComponent(transaccionId)}/reversa`,
    cuerpo: { fecha: null, notas: null },
    clave: `deshacer-${transaccionId}`,
  });
  if (!respuesta.ok) {
    return { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje) };
  }
  revalidatePath('/', 'layout');
  return { tipo: 'listo' };
}

export type ResultadoDeCrearCuenta = { readonly tipo: 'listo'; readonly id: string } | { readonly tipo: 'error'; readonly mensaje: string };

const esquemaDeCuentaNueva = z.object({ nombre: z.string().trim().min(1).max(60), tipo: z.enum(['persona', 'ingreso']) });

export async function crearCuenta(nombre: string, tipo: 'persona' | 'ingreso'): Promise<ResultadoDeCrearCuenta> {
  const leido = esquemaDeCuentaNueva.safeParse({ nombre, tipo });
  if (!leido.success) {
    return { tipo: 'error', mensaje: 'Ponle un nombre de 60 letras o menos.' };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const enviar = clienteDeLaApi(sesion.token);
  const respuesta = await enviar({ metodo: 'POST', ruta: '/cuentas', cuerpo: { ...leido.data, diaDeCorte: null, diaLimite: null } });
  if (!respuesta.ok) {
    return { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje) };
  }
  const creada = esquemaDeCuentaCreada.safeParse(respuesta.datos);
  return creada.success ? { tipo: 'listo', id: creada.data.id } : { tipo: 'error', mensaje: mensajeDelError(null, null) };
}
