'use server';

import { revalidatePath } from 'next/cache';
import { esquemaDePeriodo } from '@/funcionalidades/onboarding/esquemas/periodo';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { crearPeriodo, type ResultadoDeCrearPeriodo } from '../servicios/crear-periodo';

export async function crearMiPeriodo(periodo: unknown): Promise<ResultadoDeCrearPeriodo> {
  const leido = esquemaDePeriodo.safeParse(periodo);
  if (!leido.success) {
    return { tipo: 'error', mensaje: 'Revisa las fechas de tu periodo.' };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'error', mensaje: 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.' };
  }
  const resultado = await crearPeriodo(clienteDeLaApi(sesion.token), leido.data);
  if (resultado.tipo === 'listo') {
    revalidatePath('/', 'layout');
  }
  return resultado;
}
