import { type Centavos, centavos, negar } from './dinero.js';
import { CuentaNoEsDeInversion, SinDiferencia } from './errores.js';
import type { MovimientoBorrador } from './movimientos.js';
import type { MovimientoPresupuestoBorrador } from './presupuesto.js';

export interface CuentaDeInversion {
  readonly id: string;
  readonly esInversion: boolean;
  readonly saldo: Centavos;
}

export type CambioDeInversion =
  | { readonly tipo: 'ganancia'; readonly monto: Centavos }
  | { readonly tipo: 'perdida'; readonly monto: Centavos };

export interface MovimientosDeInversion {
  readonly movimientos: readonly MovimientoBorrador[];
  readonly movimientosPresupuesto: readonly MovimientoPresupuestoBorrador[];
}

export function cambioDeInversion(cuenta: CuentaDeInversion, saldoReal: Centavos): CambioDeInversion {
  if (!cuenta.esInversion) {
    throw new CuentaNoEsDeInversion();
  }
  const diferencia: bigint = saldoReal - cuenta.saldo;
  if (diferencia === 0n) {
    throw new SinDiferencia();
  }
  return diferencia > 0n ? { tipo: 'ganancia', monto: centavos(diferencia) } : { tipo: 'perdida', monto: centavos(-diferencia) };
}

export function construirGananciaDeInversion(datos: {
  readonly cuentaId: string;
  readonly fuenteId: string;
  readonly sobreId: string;
  readonly monto: Centavos;
}): MovimientosDeInversion {
  return {
    movimientos: [
      { cuentaId: datos.fuenteId, monto: negar(datos.monto) },
      { cuentaId: datos.cuentaId, monto: datos.monto },
    ],
    movimientosPresupuesto: [{ sobreId: datos.sobreId, monto: datos.monto, clase: 'ingreso' }],
  };
}

export function construirPerdidaDeInversion(datos: {
  readonly cuentaId: string;
  readonly categoriaId: string;
  readonly sobreId: string;
  readonly monto: Centavos;
}): MovimientosDeInversion {
  return {
    movimientos: [
      { cuentaId: datos.cuentaId, monto: negar(datos.monto) },
      { cuentaId: datos.categoriaId, monto: datos.monto },
    ],
    movimientosPresupuesto: [{ sobreId: datos.sobreId, monto: negar(datos.monto), clase: 'gasto' }],
  };
}
