'use server';

import { revalidatePath } from 'next/cache';
import type { ResultadoDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { esquemaDeCategoriaEnviada } from '../esquemas/categorias';
import { archivarCategoria, crearCategoria, eliminarCategoria, guardarCategoria, type ResultadoDeCategoria } from '../servicios/categorias';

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

export async function crearMiCategoria(datos: unknown): Promise<ResultadoDeCategoria> {
  const leidos = esquemaDeCategoriaEnviada.safeParse(datos);
  if (!leidos.success) {
    return DATOS_INVALIDOS;
  }
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await crearCategoria(enviar, leidos.data));
}

export async function guardarMiCategoria(categoriaId: string, datos: unknown): Promise<ResultadoDeCategoria> {
  const leidos = esquemaDeCategoriaEnviada.safeParse(datos);
  if (!leidos.success) {
    return DATOS_INVALIDOS;
  }
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await guardarCategoria(enviar, categoriaId, leidos.data));
}

export async function eliminarMiCategoria(categoriaId: string): Promise<ResultadoDeBaja> {
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await eliminarCategoria(enviar, categoriaId));
}

export async function archivarMiCategoria(categoriaId: string): Promise<ResultadoDeBaja> {
  const enviar = await conexion();
  return enviar === null ? SESION_CERRADA : alTerminar(await archivarCategoria(enviar, categoriaId));
}
