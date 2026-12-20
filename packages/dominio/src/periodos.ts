import { type Centavos, centavos } from './dinero.js';
import { MovimientosFueraDelPeriodo, PeriodoNoContiguo, PeriodoYaCerrado, RangoDePeriodoInvalido } from './errores.js';
import { diaSiguiente, diasDelMes, escribirFecha, leerFecha, MILISEGUNDOS_POR_DIA } from './fechas.js';

export interface RangoDeFechas {
  readonly inicia: string;
  readonly termina: string;
}

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export function validarFecha(fecha: string): void {
  leerFecha(fecha);
}

export function nombrePorDefecto(inicia: string): string {
  const { anio, mes } = leerFecha(inicia);
  return `${MESES[mes - 1] ?? ''} ${String(anio)}`;
}

function diaDePagoEn(anio: number, mes: number, diaDePago: number): number {
  return Math.min(diaDePago, diasDelMes(anio, mes));
}

export function terminoSugerido(inicia: string, diaDePago: number): string {
  const { anio, mes, dia } = leerFecha(inicia);
  const pagoEsteMes = diaDePagoEn(anio, mes, diaDePago);
  if (pagoEsteMes > dia) {
    return escribirFecha(new Date(Date.UTC(anio, mes - 1, pagoEsteMes) - MILISEGUNDOS_POR_DIA));
  }
  const anioSiguiente = mes === 12 ? anio + 1 : anio;
  const mesSiguiente = mes === 12 ? 1 : mes + 1;
  const pago = Date.UTC(anioSiguiente, mesSiguiente - 1, diaDePagoEn(anioSiguiente, mesSiguiente, diaDePago));
  return escribirFecha(new Date(pago - MILISEGUNDOS_POR_DIA));
}

export function periodoSiguiente(terminaElAnterior: string, diaDePago: number): RangoDeFechas {
  const inicia = diaSiguiente(terminaElAnterior);
  return { inicia, termina: terminoSugerido(inicia, diaDePago) };
}

export function sigueAlAnterior(inicia: string, terminaElAnterior: string): boolean {
  return inicia === diaSiguiente(terminaElAnterior);
}

export function validarRango(rango: RangoDeFechas): void {
  leerFecha(rango.inicia);
  leerFecha(rango.termina);
  if (rango.termina < rango.inicia) {
    throw new RangoDePeriodoInvalido();
  }
}

export function seSolapan(a: RangoDeFechas, b: RangoDeFechas): boolean {
  return a.inicia <= b.termina && b.inicia <= a.termina;
}

export interface EdicionDeFechas {
  readonly actual: RangoDeFechas & { readonly cerrado: boolean };
  readonly nuevo: RangoDeFechas;
  readonly terminaElAnterior: string | null;
  readonly fechasDelPeriodo: { readonly primera: string | null; readonly ultima: string | null };
}

export function validarEdicionDeFechas(edicion: EdicionDeFechas): void {
  if (edicion.actual.cerrado) {
    throw new PeriodoYaCerrado();
  }
  validarRango(edicion.nuevo);
  if (edicion.terminaElAnterior !== null && !sigueAlAnterior(edicion.nuevo.inicia, edicion.terminaElAnterior)) {
    throw new PeriodoNoContiguo();
  }
  const { primera, ultima } = edicion.fechasDelPeriodo;
  if ((primera !== null && primera < edicion.nuevo.inicia) || (ultima !== null && ultima > edicion.nuevo.termina)) {
    throw new MovimientosFueraDelPeriodo();
  }
}

export interface PeriodoParaElAhorro extends RangoDeFechas {
  readonly id: string;
  readonly nombre: string;
  readonly cerrado: boolean;
}

export interface AhorroDelPeriodo extends PeriodoParaElAhorro {
  readonly ahorrado: Centavos;
  readonly acumulado: Centavos;
}

export function ahorroPorPeriodo(
  periodos: readonly PeriodoParaElAhorro[],
  netoDeAhorroPorPeriodo: ReadonlyMap<string, bigint>,
): AhorroDelPeriodo[] {
  let acumulado = 0n;
  return [...periodos]
    .sort((a, b) => a.inicia.localeCompare(b.inicia))
    .map((periodo) => {
      const ahorrado = netoDeAhorroPorPeriodo.get(periodo.id) ?? 0n;
      acumulado += ahorrado;
      return { ...periodo, ahorrado: centavos(ahorrado), acumulado: centavos(acumulado) };
    });
}
