'use server';

import { revalidatePath } from 'next/cache';
import type { ResultadoDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { esquemaDeCambiosDeSobreEnviados, esquemaDeSobreEnviado } from '../esquemas/sobre-nuevo';
import { archivarSobre, crearSobre, eliminarSobre, guardarSobre, type ResultadoDeCrearSobre, type ResultadoDeGuardarSobre } from '../servicios/guardar-sobres';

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

export async function crearMiSobre(datos: unknown): Promise<ResultadoDeCrearSobre> {
  const leidos = esquemaDeSobreEnviado.safeParse(datos);
  if (!leidos.success) {
    return DATOS_INVALIDOS;
  }
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await crearSobre(enviar, leidos.data));
}

export async function guardarMiSobre(sobreId: string, datos: unknown): Promise<ResultadoDeGuardarSobre> {
  const leidos = esquemaDeCambiosDeSobreEnviados.safeParse(datos);
  if (!leidos.success) {
    return DATOS_INVALIDOS;
  }
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await guardarSobre(enviar, sobreId, leidos.data));
}

export async function eliminarMiSobre(sobreId: string): Promise<ResultadoDeBaja> {
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await eliminarSobre(enviar, sobreId));
}

export async function archivarMiSobre(sobreId: string): Promise<ResultadoDeBaja> {
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await archivarSobre(enviar, sobreId));
}
