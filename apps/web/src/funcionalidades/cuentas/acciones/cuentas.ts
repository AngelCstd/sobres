'use server';

import { revalidatePath } from 'next/cache';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { esquemaDeCambiosEnviados, esquemaDeCuentaEnviada } from '../esquemas/cuenta-enviada';
import {
  archivarCuenta,
  crearCuenta,
  eliminarCuenta,
  guardarCambios,
  reactivarCuenta,
  type ResultadoDeCrear,
  type ResultadoDeEliminar,
  type ResultadoDeGuardar,
} from '../servicios/guardar-cuentas';

const SESION_CERRADA = { tipo: 'error', mensaje: 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.' } as const;
const DATOS_INVALIDOS = { tipo: 'error', mensaje: 'Algo de lo que escribiste no se pudo leer. Revísalo.' } as const;

async function conexion() {
  const sesion = await leerSesion();
  return sesion === null ? null : clienteDeLaApi(sesion.token);
}

function alTerminar<R extends { readonly tipo: string }>(resultado: R): R {
  if (resultado.tipo === 'listo') {
    revalidatePath('/', 'layout');
  }
  return resultado;
}

export async function crearMiCuenta(datos: unknown, clave: string): Promise<ResultadoDeCrear> {
  const leidos = esquemaDeCuentaEnviada.safeParse(datos);
  if (!leidos.success) {
    return DATOS_INVALIDOS;
  }
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await crearCuenta(enviar, leidos.data, clave));
}

export async function guardarMiCuenta(cuentaId: string, datos: unknown): Promise<ResultadoDeGuardar> {
  const leidos = esquemaDeCambiosEnviados.safeParse(datos);
  if (!leidos.success) {
    return DATOS_INVALIDOS;
  }
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await guardarCambios(enviar, cuentaId, leidos.data));
}

export async function eliminarMiCuenta(cuentaId: string): Promise<ResultadoDeEliminar> {
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await eliminarCuenta(enviar, cuentaId));
}

export async function archivarMiCuenta(cuentaId: string): Promise<ResultadoDeGuardar> {
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await archivarCuenta(enviar, cuentaId));
}

export async function reactivarMiCuenta(cuentaId: string): Promise<ResultadoDeGuardar> {
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await reactivarCuenta(enviar, cuentaId));
}
