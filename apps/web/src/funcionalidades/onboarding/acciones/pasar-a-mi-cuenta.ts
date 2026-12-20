'use server';

import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { esquemaDeDemoParaPasar } from '../esquemas/demo-para-pasar';
import { type Hechos, pasarDemo, type ResultadoDePasar } from '../servicios/pasar-demo';

export async function pasarAMiCuenta(demo: unknown, hechos: Hechos): Promise<ResultadoDePasar> {
  const lectura = esquemaDeDemoParaPasar.safeParse(demo);
  if (!lectura.success) {
    return { tipo: 'fallo', hechos, pendiente: 'Tu práctica', mensaje: 'Algo de tu práctica no se pudo leer. Revísalo e inténtalo otra vez.' };
  }
  const sesion = await leerSesion();
  if (sesion === null) {
    return { tipo: 'fallo', hechos, pendiente: 'Tu cuenta', mensaje: 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.' };
  }
  return pasarDemo(lectura.data, clienteDeLaApi(sesion.token), hechos);
}
