import { FechaInvalida } from './errores.js';

const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
export const MILISEGUNDOS_POR_DIA = 86_400_000;

export interface PartesDeFecha {
  readonly anio: number;
  readonly mes: number;
  readonly dia: number;
}

export function leerFecha(fecha: string): PartesDeFecha {
  const comprobada = PATRON_FECHA.test(fecha) ? new Date(`${fecha}T00:00:00Z`) : null;
  if (comprobada === null || Number.isNaN(comprobada.getTime()) || escribirFecha(comprobada) !== fecha) {
    throw new FechaInvalida(fecha);
  }
  return { anio: comprobada.getUTCFullYear(), mes: comprobada.getUTCMonth() + 1, dia: comprobada.getUTCDate() };
}

export function escribirFecha(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

export function diaSiguiente(fecha: string): string {
  const { anio, mes, dia } = leerFecha(fecha);
  return escribirFecha(new Date(Date.UTC(anio, mes - 1, dia) + MILISEGUNDOS_POR_DIA));
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / MILISEGUNDOS_POR_DIA);
}
