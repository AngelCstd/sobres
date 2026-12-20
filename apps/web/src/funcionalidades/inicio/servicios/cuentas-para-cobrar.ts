import type { EnviarALaApi } from '@/compartido/api/contrato';
import type { OpcionDelCatalogo } from '@/funcionalidades/onboarding/servicios/catalogo-del-pago';
import { esquemaDeCuentas } from '@/funcionalidades/registro/esquemas/catalogo';
import { opcionDeEfectivo } from '@/funcionalidades/registro/servicios/catalogo-de-registro';
import type { PantallaDelInicio } from './pantalla-del-inicio';

export function hayCobros(pantalla: PantallaDelInicio): boolean {
  return pantalla.avisos.some((aviso) => aviso.cobro !== undefined);
}

export async function leerCuentasParaCobrar(enviar: EnviarALaApi): Promise<OpcionDelCatalogo[]> {
  const respuesta = await enviar({ metodo: 'GET', ruta: '/cuentas' });
  if (!respuesta.ok) {
    return [];
  }
  const cuentas = esquemaDeCuentas.safeParse(respuesta.datos);
  return cuentas.success ? cuentas.data.flatMap((cuenta) => (cuenta.tipo === 'efectivo' ? [opcionDeEfectivo(cuenta)] : [])) : [];
}
