import { z } from 'zod';
import type { EnviarALaApi } from '@/compartido/api/contrato';

export const RUTA_DEL_ONBOARDING = '/bienvenida';

const listaDePeriodos = z.array(z.unknown());

export async function necesitaOnboarding(enviar: EnviarALaApi): Promise<boolean> {
  const respuesta = await enviar({ metodo: 'GET', ruta: '/periodos' });
  if (!respuesta.ok) {
    return false;
  }
  const lectura = listaDePeriodos.safeParse(respuesta.datos);
  return lectura.success && lectura.data.length === 0;
}
