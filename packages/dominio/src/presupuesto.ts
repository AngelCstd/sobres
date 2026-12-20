import { type Centavos, centavos, negar } from './dinero.js';
import { MismoSobre, MontoNoPositivo, PagoSinPartes, PrestamoSinSobre } from './errores.js';

export type ClasePresupuesto =
  | 'saldo_inicial'
  | 'ingreso'
  | 'asignacion'
  | 'mover'
  | 'gasto'
  | 'tarjeta'
  | 'pago_tarjeta'
  | 'prestamo'
  | 'cobro'
  | 'deuda'
  | 'pago_deuda'
  | 'cierre'
  | 'cobertura';

export interface MovimientoPresupuestoBorrador {
  readonly sobreId: string;
  readonly monto: Centavos;
  readonly clase: ClasePresupuesto;
  readonly parte?: number;
}

function exigirMontoPositivo(monto: Centavos): void {
  if (monto <= 0n) {
    throw new MontoNoPositivo();
  }
}

function entra(sobreId: string, monto: Centavos, clase: ClasePresupuesto): MovimientoPresupuestoBorrador {
  return { sobreId, monto, clase };
}

function sale(sobreId: string, monto: Centavos, clase: ClasePresupuesto): MovimientoPresupuestoBorrador {
  return { sobreId, monto: negar(monto), clase };
}

function pasarEntreSobres(
  origenId: string,
  destinoId: string,
  monto: Centavos,
  clase: ClasePresupuesto,
): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(monto);
  if (origenId === destinoId) {
    throw new MismoSobre();
  }
  return [sale(origenId, monto, clase), entra(destinoId, monto, clase)];
}

export function presupuestoDeSaldoInicial(datos: {
  porRepartirId: string;
  efectivoInicial: Centavos;
}): MovimientoPresupuestoBorrador[] {
  if (datos.efectivoInicial === 0n) {
    return [];
  }
  return [entra(datos.porRepartirId, datos.efectivoInicial, 'saldo_inicial')];
}

export function presupuestoDeIngreso(datos: { porRepartirId: string; monto: Centavos }): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  return [entra(datos.porRepartirId, datos.monto, 'ingreso')];
}

export function asignarASobre(datos: {
  porRepartirId: string;
  sobreId: string;
  monto: Centavos;
}): MovimientoPresupuestoBorrador[] {
  return pasarEntreSobres(datos.porRepartirId, datos.sobreId, datos.monto, 'asignacion');
}

export function moverEntreSobres(datos: {
  sobreOrigenId: string;
  sobreDestinoId: string;
  monto: Centavos;
}): MovimientoPresupuestoBorrador[] {
  return pasarEntreSobres(datos.sobreOrigenId, datos.sobreDestinoId, datos.monto, 'mover');
}

export function presupuestoDeGasto(datos: {
  sobreId: string;
  monto: Centavos;
  pagoDeTarjetaId: string | null;
}): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  const delSobre = sale(datos.sobreId, datos.monto, 'gasto');
  if (datos.pagoDeTarjetaId === null) {
    return [delSobre];
  }
  return [delSobre, entra(datos.pagoDeTarjetaId, datos.monto, 'tarjeta')];
}

export interface SalidaDeUnPago {
  readonly sobreId: string | null;
  readonly monto: Centavos;
  readonly clase: 'gasto' | 'prestamo';
}

function salidaDeLaParte(salida: SalidaDeUnPago, parte: number, conTarjeta: boolean): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(salida.monto);
  if (conTarjeta && salida.clase === 'prestamo') {
    return [];
  }
  if (salida.sobreId === null) {
    throw new PrestamoSinSobre();
  }
  return [{ ...sale(salida.sobreId, salida.monto, salida.clase), parte }];
}

export function presupuestoDePagoDividido(datos: {
  salidas: readonly SalidaDeUnPago[];
  pagoDeTarjetaId: string | null;
}): MovimientoPresupuestoBorrador[] {
  if (datos.salidas.length === 0) {
    throw new PagoSinPartes();
  }
  const conTarjeta = datos.pagoDeTarjetaId !== null;
  const deLosSobres = datos.salidas.flatMap((salida, parte) => salidaDeLaParte(salida, parte, conTarjeta));
  if (datos.pagoDeTarjetaId === null || deLosSobres.length === 0) {
    return deLosSobres;
  }
  const total = centavos(deLosSobres.reduce<bigint>((suma, salida) => suma - salida.monto, 0n));
  return [...deLosSobres, entra(datos.pagoDeTarjetaId, total, 'tarjeta')];
}

function loQueAlcanza(monto: Centavos, disponible: Centavos): Centavos {
  if (disponible <= 0n) {
    return centavos(0n);
  }
  return disponible < monto ? disponible : monto;
}

export function presupuestoDePagoDeTarjeta(datos: {
  pagoDeTarjetaId: string;
  monto: Centavos;
  disponibleEnElPago: Centavos;
  sobreDelFaltanteId: string;
}): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  if (datos.sobreDelFaltanteId === datos.pagoDeTarjetaId) {
    throw new MismoSobre();
  }
  const delPago = loQueAlcanza(datos.monto, datos.disponibleEnElPago);
  const faltante = centavos(datos.monto - delPago);
  return [
    ...(delPago > 0n ? [sale(datos.pagoDeTarjetaId, delPago, 'pago_tarjeta')] : []),
    ...(faltante > 0n ? [sale(datos.sobreDelFaltanteId, faltante, 'pago_tarjeta')] : []),
  ];
}

export function presupuestoDeTraspasoEntreTarjetas(datos: {
  pagoDeLaQuePagaId: string;
  pagoDeLaPagadaId: string;
  monto: Centavos;
  disponibleEnElPagoDeLaPagada: Centavos;
}): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  if (datos.pagoDeLaQuePagaId === datos.pagoDeLaPagadaId) {
    throw new MismoSobre();
  }
  const apartado = loQueAlcanza(datos.monto, datos.disponibleEnElPagoDeLaPagada);
  if (apartado === 0n) {
    return [];
  }
  return [sale(datos.pagoDeLaPagadaId, apartado, 'pago_tarjeta'), entra(datos.pagoDeLaQuePagaId, apartado, 'tarjeta')];
}

export function presupuestoDeDisposicionDeEfectivo(datos: {
  porRepartirId: string;
  monto: Centavos;
}): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  return [entra(datos.porRepartirId, datos.monto, 'deuda')];
}

export function presupuestoDePrestamo(datos: { sobreOrigenId: string; monto: Centavos }): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  return [sale(datos.sobreOrigenId, datos.monto, 'prestamo')];
}

export function presupuestoDeCobro(datos: { porRepartirId: string; monto: Centavos }): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  return [entra(datos.porRepartirId, datos.monto, 'cobro')];
}

export function presupuestoDeDeuda(datos: { porRepartirId: string; monto: Centavos }): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  return [entra(datos.porRepartirId, datos.monto, 'deuda')];
}

export function presupuestoDePagoDeDeuda(datos: { sobreOrigenId: string; monto: Centavos }): MovimientoPresupuestoBorrador[] {
  exigirMontoPositivo(datos.monto);
  return [sale(datos.sobreOrigenId, datos.monto, 'pago_deuda')];
}

export function revertirPresupuesto(originales: readonly MovimientoPresupuestoBorrador[]): MovimientoPresupuestoBorrador[] {
  return originales.map((movimiento) => ({
    sobreId: movimiento.sobreId,
    monto: negar(movimiento.monto),
    clase: movimiento.clase,
  }));
}
