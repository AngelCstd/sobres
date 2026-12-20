import { type Centavos, centavos, negar } from './dinero.js';
import { CuentaNoSeAjusta, SinDiferencia } from './errores.js';
import type { MovimientoBorrador } from './movimientos.js';
import type { MovimientoPresupuestoBorrador } from './presupuesto.js';

export interface DatosDelAjuste {
  readonly cuenta: { readonly id: string; readonly tipo: string; readonly saldo: Centavos };
  readonly saldoReal: Centavos;
  readonly sobreDelFaltanteId: string;
  readonly porRepartirId: string;
  readonly pagoDeTarjetaId: string | null;
  readonly categoriaDeAjusteId: string;
  readonly fuenteDeAjusteId: string;
}

export interface Ajuste {
  readonly movimientos: readonly MovimientoBorrador[];
  readonly movimientosPresupuesto: readonly MovimientoPresupuestoBorrador[];
}

function faltante(datos: DatosDelAjuste, monto: Centavos): Ajuste {
  const movimientos = [
    { cuentaId: datos.cuenta.id, monto: negar(monto) },
    { cuentaId: datos.categoriaDeAjusteId, monto },
  ];
  const delSobre: MovimientoPresupuestoBorrador = { sobreId: datos.sobreDelFaltanteId, monto: negar(monto), clase: 'gasto' };
  if (datos.cuenta.tipo === 'efectivo' || datos.pagoDeTarjetaId === null) {
    return { movimientos, movimientosPresupuesto: [delSobre] };
  }
  return {
    movimientos,
    movimientosPresupuesto: [delSobre, { sobreId: datos.pagoDeTarjetaId, monto, clase: 'tarjeta' }],
  };
}

function sobrante(datos: DatosDelAjuste, monto: Centavos): Ajuste {
  const movimientos = [
    { cuentaId: datos.fuenteDeAjusteId, monto: negar(monto) },
    { cuentaId: datos.cuenta.id, monto },
  ];
  const aPorRepartir: MovimientoPresupuestoBorrador = { sobreId: datos.porRepartirId, monto, clase: 'ingreso' };
  if (datos.cuenta.tipo === 'efectivo' || datos.pagoDeTarjetaId === null) {
    return { movimientos, movimientosPresupuesto: [aPorRepartir] };
  }
  return {
    movimientos,
    movimientosPresupuesto: [{ sobreId: datos.pagoDeTarjetaId, monto: negar(monto), clase: 'tarjeta' }, aPorRepartir],
  };
}

export function construirAjuste(datos: DatosDelAjuste): Ajuste {
  if (datos.cuenta.tipo !== 'efectivo' && datos.cuenta.tipo !== 'tarjeta') {
    throw new CuentaNoSeAjusta();
  }
  const diferencia: bigint = datos.saldoReal - datos.cuenta.saldo;
  if (diferencia === 0n) {
    throw new SinDiferencia();
  }
  return diferencia < 0n ? faltante(datos, centavos(-diferencia)) : sobrante(datos, centavos(diferencia));
}
