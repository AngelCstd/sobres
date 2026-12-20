import { type Centavos, centavos } from './dinero.js';
import type { ClasePresupuesto } from './presupuesto.js';

export interface MovimientoDeSobre {
  readonly monto: Centavos;
  readonly clase: ClasePresupuesto;
  readonly periodoId: string;
}

export interface SobreConMeta {
  readonly tipo: 'gasto' | 'ahorro';
  readonly montoObjetivo: Centavos;
}

export interface EstadoSobreDeGasto {
  readonly tipo: 'gasto';
  readonly asignado: Centavos;
  readonly gastado: Centavos;
  readonly falta: Centavos;
  readonly disponible: Centavos;
}

export interface EstadoSobreDeAhorro {
  readonly tipo: 'ahorro';
  readonly aportadoEstePeriodo: Centavos;
  readonly falta: Centavos;
  readonly acumulado: Centavos;
}

const CLASES_QUE_ASIGNAN: ReadonlySet<ClasePresupuesto> = new Set(['asignacion', 'mover']);
const CLASES_QUE_GASTAN: ReadonlySet<ClasePresupuesto> = new Set(['gasto', 'prestamo', 'pago_deuda']);

function sumarDonde(
  movimientos: readonly MovimientoDeSobre[],
  condicion: (movimiento: MovimientoDeSobre) => boolean,
): bigint {
  return movimientos.filter(condicion).reduce<bigint>((suma, movimiento) => suma + movimiento.monto, 0n);
}

function loQueFalta(objetivo: bigint, aportado: bigint): Centavos {
  return centavos(objetivo > aportado ? objetivo - aportado : 0n);
}

export function calcularEstadoDeSobre(datos: {
  sobre: SobreConMeta;
  movimientos: readonly MovimientoDeSobre[];
  periodoId: string;
}): EstadoSobreDeGasto | EstadoSobreDeAhorro {
  const delPeriodo = datos.movimientos.filter((movimiento) => movimiento.periodoId === datos.periodoId);
  const asignado = sumarDonde(delPeriodo, (movimiento) => CLASES_QUE_ASIGNAN.has(movimiento.clase));
  const saldo = centavos(sumarDonde(datos.movimientos, () => true));
  const falta = loQueFalta(datos.sobre.montoObjetivo, asignado);

  if (datos.sobre.tipo === 'ahorro') {
    return { tipo: 'ahorro', aportadoEstePeriodo: centavos(asignado), falta, acumulado: saldo };
  }

  const gastado = -sumarDonde(delPeriodo, (movimiento) => CLASES_QUE_GASTAN.has(movimiento.clase));
  return { tipo: 'gasto', asignado: centavos(asignado), gastado: centavos(gastado), falta, disponible: saldo };
}
