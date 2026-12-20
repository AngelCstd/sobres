import type { EnviarALaApi } from '@/compartido/api/contrato';
import { type CuentaLeida, esquemaDeCuentas, esquemaDeMovimientosDeCuenta, type MovimientoDeCuenta, type TipoDeCuentaPropia } from '../esquemas/cuentas';
import { esTipoPropio } from './textos-de-cuentas';

export const MOVIMIENTOS_DEL_DETALLE = 50;

export type Lectura<T> = { readonly tipo: 'listo'; readonly datos: T } | { readonly tipo: 'no_existe' } | { readonly tipo: 'error' };

export async function leerCuentas(enviar: EnviarALaApi, conArchivadas = false): Promise<Lectura<readonly CuentaLeida[]>> {
  const respuesta = await enviar({ metodo: 'GET', ruta: conArchivadas ? '/cuentas?incluirArchivados=true' : '/cuentas' });
  if (!respuesta.ok) {
    return { tipo: 'error' };
  }
  const cuentas = esquemaDeCuentas.safeParse(respuesta.datos);
  return cuentas.success ? { tipo: 'listo', datos: cuentas.data } : { tipo: 'error' };
}

export type CuentaPropia = CuentaLeida & { readonly tipo: TipoDeCuentaPropia };

export async function leerCuenta(enviar: EnviarALaApi, cuentaId: string): Promise<Lectura<CuentaPropia>> {
  const lectura = await leerCuentas(enviar);
  if (lectura.tipo !== 'listo') {
    return lectura;
  }
  const cuenta = lectura.datos.find((fila) => fila.id === cuentaId);
  if (cuenta === undefined || !esTipoPropio(cuenta.tipo)) {
    return { tipo: 'no_existe' };
  }
  return { tipo: 'listo', datos: { ...cuenta, tipo: cuenta.tipo } };
}

export async function leerCuentaConMovimientos(
  enviar: EnviarALaApi,
  cuentaId: string,
): Promise<Lectura<{ readonly cuenta: CuentaPropia; readonly movimientos: readonly MovimientoDeCuenta[] }>> {
  const [cuenta, respuesta] = await Promise.all([
    leerCuenta(enviar, cuentaId),
    enviar({ metodo: 'GET', ruta: `/movimientos?cuentaId=${encodeURIComponent(cuentaId)}&limite=${String(MOVIMIENTOS_DEL_DETALLE)}` }),
  ]);
  if (cuenta.tipo !== 'listo') {
    return cuenta;
  }
  if (!respuesta.ok) {
    return { tipo: 'error' };
  }
  const movimientos = esquemaDeMovimientosDeCuenta.safeParse(respuesta.datos);
  return movimientos.success ? { tipo: 'listo', datos: { cuenta: cuenta.datos, movimientos: movimientos.data.movimientos } } : { tipo: 'error' };
}

export async function leerCuentasArchivadas(enviar: EnviarALaApi): Promise<Lectura<readonly CuentaPropia[]>> {
  const lectura = await leerCuentas(enviar, true);
  if (lectura.tipo !== 'listo') {
    return lectura;
  }
  return { tipo: 'listo', datos: lectura.datos.flatMap((cuenta) => (cuenta.archivada && esTipoPropio(cuenta.tipo) ? [{ ...cuenta, tipo: cuenta.tipo }] : [])) };
}
