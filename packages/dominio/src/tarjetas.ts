import { type Centavos, centavos } from './dinero.js';
import { DiaDeTarjetaInvalido } from './errores.js';
import { diasDelMes, diasEntre, escribirFecha, leerFecha } from './fechas.js';

export interface DiasDeTarjeta {
  readonly diaDeCorte: number;
  readonly diaLimite: number;
}

export interface CicloDeTarjeta {
  readonly ultimoCorte: string;
  readonly siguienteCorte: string;
  readonly fechaLimite: string;
  readonly diasParaLaFechaLimite: number;
}

export interface MovimientoDeTarjeta {
  readonly fecha: string;
  readonly monto: Centavos;
}

export interface CuentaDelCorte {
  readonly porPagarDelCorte: Centavos;
  readonly gastadoDesdeElCorte: Centavos;
}

interface Mes {
  readonly anio: number;
  readonly mes: number;
}

const ULTIMO_DIA_POSIBLE = 31;

function esDiaValido(dia: number): boolean {
  return Number.isInteger(dia) && dia >= 1 && dia <= ULTIMO_DIA_POSIBLE;
}

export function validarDiasDeTarjeta(dias: DiasDeTarjeta): void {
  if (!esDiaValido(dias.diaDeCorte) || !esDiaValido(dias.diaLimite)) {
    throw new DiaDeTarjetaInvalido();
  }
}

function moverMeses(mes: Mes, cuantos: number): Mes {
  const indice = mes.anio * 12 + (mes.mes - 1) + cuantos;
  return { anio: Math.floor(indice / 12), mes: (indice % 12) + 1 };
}

function fechaEn(mes: Mes, dia: number): string {
  return escribirFecha(new Date(Date.UTC(mes.anio, mes.mes - 1, Math.min(dia, diasDelMes(mes.anio, mes.mes)))));
}

export function cicloDeTarjeta(hoy: string, dias: DiasDeTarjeta): CicloDeTarjeta {
  validarDiasDeTarjeta(dias);
  const { anio, mes } = leerFecha(hoy);
  const esteMes = { anio, mes };
  const corteDeEsteMes = fechaEn(esteMes, dias.diaDeCorte);
  const mesDelCorte = corteDeEsteMes <= hoy ? esteMes : moverMeses(esteMes, -1);
  const ultimoCorte = fechaEn(mesDelCorte, dias.diaDeCorte);
  const limiteEnElMesDelCorte = fechaEn(mesDelCorte, dias.diaLimite);
  const fechaLimite =
    limiteEnElMesDelCorte > ultimoCorte ? limiteEnElMesDelCorte : fechaEn(moverMeses(mesDelCorte, 1), dias.diaLimite);
  return {
    ultimoCorte,
    siguienteCorte: fechaEn(moverMeses(mesDelCorte, 1), dias.diaDeCorte),
    fechaLimite,
    diasParaLaFechaLimite: diasEntre(hoy, fechaLimite),
  };
}

function sumar(montos: readonly Centavos[]): bigint {
  return montos.reduce<bigint>((total, monto) => total + monto, 0n);
}

export function cuentaDelCorte(movimientos: readonly MovimientoDeTarjeta[], ultimoCorte: string): CuentaDelCorte {
  const hastaElCorte = movimientos.filter((movimiento) => movimiento.fecha <= ultimoCorte);
  const despuesDelCorte = movimientos.filter((movimiento) => movimiento.fecha > ultimoCorte);
  const deudaAlCorte = -sumar(hastaElCorte.map((movimiento) => movimiento.monto));
  const abonado = sumar(despuesDelCorte.filter((movimiento) => movimiento.monto > 0n).map((movimiento) => movimiento.monto));
  const cargado = -sumar(despuesDelCorte.filter((movimiento) => movimiento.monto < 0n).map((movimiento) => movimiento.monto));
  const pendiente = deudaAlCorte - abonado;
  return { porPagarDelCorte: centavos(pendiente > 0n ? pendiente : 0n), gastadoDesdeElCorte: centavos(cargado) };
}
