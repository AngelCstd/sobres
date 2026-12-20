import type { EnviarALaApi } from '@/compartido/api/contrato';
import {
  esquemaDelPeriodoActual,
  esquemaDeMovimientosDelSobre,
  esquemaDeSobres,
  esquemaDeTarjetas,
  type MovimientoDelSobre,
  type PeriodoActual,
  type SobreLeido,
  type TarjetaLeida,
} from '../esquemas/sobres';

export type DatosDeSobres = { readonly periodo: PeriodoActual; readonly sobres: readonly SobreLeido[]; readonly tarjetas: readonly TarjetaLeida[] };

export type Lectura<T> = { readonly tipo: 'listo'; readonly datos: T } | { readonly tipo: 'sin_periodo' } | { readonly tipo: 'no_existe' } | { readonly tipo: 'error' };

export async function leerSobres(enviar: EnviarALaApi): Promise<Lectura<DatosDeSobres>> {
  const resumen = await enviar({ metodo: 'GET', ruta: '/resumen' });
  if (!resumen.ok) {
    return resumen.codigo === 'SIN_PERIODO_ABIERTO' ? { tipo: 'sin_periodo' } : { tipo: 'error' };
  }
  const periodo = esquemaDelPeriodoActual.safeParse(resumen.datos);
  if (!periodo.success) {
    return { tipo: 'error' };
  }
  const [sobres, cuentas] = await Promise.all([
    enviar({ metodo: 'GET', ruta: `/sobres?periodoId=${encodeURIComponent(periodo.data.periodo.id)}` }),
    enviar({ metodo: 'GET', ruta: '/cuentas' }),
  ]);
  if (!sobres.ok || !cuentas.ok) {
    return { tipo: 'error' };
  }
  const leidos = esquemaDeSobres.safeParse(sobres.datos);
  const tarjetas = esquemaDeTarjetas.safeParse(cuentas.datos);
  if (!leidos.success || !tarjetas.success) {
    return { tipo: 'error' };
  }
  return { tipo: 'listo', datos: { periodo: periodo.data.periodo, sobres: leidos.data, tarjetas: tarjetas.data.filter((cuenta) => cuenta.tipo === 'tarjeta') } };
}

export type DatosDelSobre = DatosDeSobres & { readonly sobre: SobreLeido; readonly movimientos: readonly MovimientoDelSobre[] };

export async function leerSobre(enviar: EnviarALaApi, sobreId: string): Promise<Lectura<DatosDelSobre>> {
  const lectura = await leerSobres(enviar);
  if (lectura.tipo !== 'listo') {
    return lectura;
  }
  const sobre = lectura.datos.sobres.find((fila) => fila.sobre.id === sobreId && (fila.sobre.tipo === 'gasto' || fila.sobre.tipo === 'ahorro'));
  if (sobre === undefined) {
    return { tipo: 'no_existe' };
  }
  const respuesta = await enviar({ metodo: 'GET', ruta: `/sobres/${encodeURIComponent(sobreId)}/movimientos` });
  if (!respuesta.ok) {
    return { tipo: 'error' };
  }
  const movimientos = esquemaDeMovimientosDelSobre.safeParse(respuesta.datos);
  if (!movimientos.success) {
    return { tipo: 'error' };
  }
  return {
    tipo: 'listo',
    datos: { ...lectura.datos, sobre, movimientos: movimientos.data.filter((movimiento) => movimiento.fecha >= lectura.datos.periodo.inicia) },
  };
}
