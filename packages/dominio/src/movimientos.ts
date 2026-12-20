import { type Centavos, centavos, negar } from './dinero.js';
import {
  CuentaRepetida,
  MismaCuenta,
  MontoNoPositivo,
  PagoSinPartes,
  PartesNoSumanElTotal,
  ReversaVacia,
  SaldoInicialVacio,
} from './errores.js';

export interface MovimientoBorrador {
  readonly cuentaId: string;
  readonly monto: Centavos;
  readonly notas?: string;
  readonly parte?: number;
}

function exigirMontoPositivo(monto: Centavos): void {
  if (monto <= 0n) {
    throw new MontoNoPositivo();
  }
}

function exigirCuentasDistintas(origenId: string, destinoId: string): void {
  if (origenId === destinoId) {
    throw new MismaCuenta();
  }
}

function moverEntre(origenId: string, destinoId: string, monto: Centavos): MovimientoBorrador[] {
  exigirMontoPositivo(monto);
  exigirCuentasDistintas(origenId, destinoId);
  return [
    { cuentaId: origenId, monto: negar(monto) },
    { cuentaId: destinoId, monto },
  ];
}

export function construirIngreso(datos: {
  fuenteIngresoId: string;
  cuentaDestinoId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  return moverEntre(datos.fuenteIngresoId, datos.cuentaDestinoId, datos.monto);
}

export function construirGasto(datos: {
  cuentaOrigenId: string;
  cuentaGastosId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  return moverEntre(datos.cuentaOrigenId, datos.cuentaGastosId, datos.monto);
}

export function construirPagoDividido(datos: {
  cuentaOrigenId: string;
  total: Centavos;
  destinos: readonly MovimientoBorrador[];
}): MovimientoBorrador[] {
  exigirMontoPositivo(datos.total);
  if (datos.destinos.length === 0) {
    throw new PagoSinPartes();
  }
  for (const destino of datos.destinos) {
    exigirMontoPositivo(destino.monto);
    exigirCuentasDistintas(datos.cuentaOrigenId, destino.cuentaId);
  }
  const suma = datos.destinos.reduce<bigint>((total, destino) => total + destino.monto, 0n);
  if (suma !== datos.total) {
    throw new PartesNoSumanElTotal();
  }
  return [
    { cuentaId: datos.cuentaOrigenId, monto: negar(datos.total) },
    ...datos.destinos.map((destino, parte) => ({ ...destino, parte })),
  ];
}

export function construirTransferencia(datos: {
  cuentaOrigenId: string;
  cuentaDestinoId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  return moverEntre(datos.cuentaOrigenId, datos.cuentaDestinoId, datos.monto);
}

export function construirPrestamo(datos: {
  cuentaOrigenId: string;
  cuentaPersonaId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  return moverEntre(datos.cuentaOrigenId, datos.cuentaPersonaId, datos.monto);
}

export function construirCobroDePrestamo(datos: {
  cuentaPersonaId: string;
  cuentaDestinoId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  return moverEntre(datos.cuentaPersonaId, datos.cuentaDestinoId, datos.monto);
}

export function construirDeuda(datos: {
  cuentaPersonaId: string;
  cuentaDestinoId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  return moverEntre(datos.cuentaPersonaId, datos.cuentaDestinoId, datos.monto);
}

export function construirPagoDeDeuda(datos: {
  cuentaOrigenId: string;
  cuentaPersonaId: string;
  monto: Centavos;
}): MovimientoBorrador[] {
  return moverEntre(datos.cuentaOrigenId, datos.cuentaPersonaId, datos.monto);
}

export function construirSaldoInicial(datos: {
  saldos: readonly MovimientoBorrador[];
  cuentaCapitalId: string;
}): MovimientoBorrador[] {
  const cuentas = datos.saldos.map((saldo) => saldo.cuentaId);
  if (new Set(cuentas).size !== cuentas.length) {
    throw new CuentaRepetida();
  }

  const conSaldo = datos.saldos.filter((saldo) => saldo.monto !== 0n);
  if (conSaldo.length === 0) {
    throw new SaldoInicialVacio();
  }

  const total = conSaldo.reduce<bigint>((suma, saldo) => suma + saldo.monto, 0n);
  if (total === 0n) {
    return conSaldo;
  }
  return [...conSaldo, { cuentaId: datos.cuentaCapitalId, monto: centavos(-total) }];
}

export function construirReversa(originales: readonly MovimientoBorrador[]): MovimientoBorrador[] {
  if (originales.length === 0) {
    throw new ReversaVacia();
  }
  return originales.map((movimiento) => ({ cuentaId: movimiento.cuentaId, monto: negar(movimiento.monto) }));
}
