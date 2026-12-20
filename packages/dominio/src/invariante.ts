import type { MovimientoBorrador } from './movimientos.js';
import type { MovimientoPresupuestoBorrador } from './presupuesto.js';

export function descuadreDelPresupuesto(datos: {
  movimientosDeDinero: readonly MovimientoBorrador[];
  cuentasDeEfectivo: ReadonlySet<string>;
  movimientosDePresupuesto: readonly MovimientoPresupuestoBorrador[];
}): bigint {
  const efectivo = datos.movimientosDeDinero
    .filter((movimiento) => datos.cuentasDeEfectivo.has(movimiento.cuentaId))
    .reduce<bigint>((suma, movimiento) => suma + movimiento.monto, 0n);
  const enSobres = datos.movimientosDePresupuesto.reduce<bigint>((suma, movimiento) => suma + movimiento.monto, 0n);
  return enSobres - efectivo;
}
