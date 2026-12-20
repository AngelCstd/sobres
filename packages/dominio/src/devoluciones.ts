import { type Centavos, negar } from './dinero.js';
import { DevolucionExcedeLoGastado, MismaCuenta, MontoNoPositivo } from './errores.js';
import type { MovimientoBorrador } from './movimientos.js';
import type { MovimientoPresupuestoBorrador } from './presupuesto.js';

function exigirMontoPositivo(monto: Centavos): void {
  if (monto <= 0n) {
    throw new MontoNoPositivo();
  }
}

export function construirDevolucion(datos: {
  categoriaId: string;
  cuentaQuePagoId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  exigirMontoPositivo(datos.monto);
  if (datos.categoriaId === datos.cuentaQuePagoId) {
    throw new MismaCuenta();
  }
  return [
    { cuentaId: datos.categoriaId, monto: negar(datos.monto) },
    { cuentaId: datos.cuentaQuePagoId, monto: datos.monto },
  ];
}

export function presupuestoDeDevolucion(datos: {
  sobreId: string;
  monto: Centavos;
  pagoDeTarjetaId: string | null;
}): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  const alSobre: MovimientoPresupuestoBorrador = { sobreId: datos.sobreId, monto: datos.monto, clase: 'gasto' };
  if (datos.pagoDeTarjetaId === null) {
    return [alSobre];
  }
  return [alSobre, { sobreId: datos.pagoDeTarjetaId, monto: negar(datos.monto), clase: 'tarjeta' }];
}

export interface LoYaDevuelto {
  readonly movimientos: readonly MovimientoBorrador[];
  readonly movimientosPresupuesto: readonly MovimientoPresupuestoBorrador[];
}

function sumar(montos: readonly Centavos[]): bigint {
  return montos.reduce<bigint>((total, monto) => total + monto, 0n);
}

function gastoDelSobre(lineas: readonly MovimientoPresupuestoBorrador[], sobreId: string): bigint {
  return -sumar(lineas.filter((linea) => linea.sobreId === sobreId && linea.clase === 'gasto').map((linea) => linea.monto));
}

function gastoDeLaCategoria(lineas: readonly MovimientoBorrador[], categoriaId: string): bigint {
  return sumar(lineas.filter((linea) => linea.cuentaId === categoriaId).map((linea) => linea.monto));
}

export function exigirQueQuedePorDevolver(datos: {
  original: LoYaDevuelto;
  devuelto: LoYaDevuelto;
  sobreId: string;
  categoriaId: string;
  monto: Centavos;
}): void {
  const quedaEnElSobre =
    gastoDelSobre(datos.original.movimientosPresupuesto, datos.sobreId) +
    gastoDelSobre(datos.devuelto.movimientosPresupuesto, datos.sobreId);
  const quedaEnLaCategoria =
    gastoDeLaCategoria(datos.original.movimientos, datos.categoriaId) +
    gastoDeLaCategoria(datos.devuelto.movimientos, datos.categoriaId);
  if (datos.monto > quedaEnElSobre || datos.monto > quedaEnLaCategoria) {
    throw new DevolucionExcedeLoGastado();
  }
}
