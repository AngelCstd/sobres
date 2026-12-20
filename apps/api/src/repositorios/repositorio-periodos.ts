import type { MovimientoPresupuestoBorrador, SobreAlCierre } from '@presupuestos/dominio';
import type { Periodo, PeriodoConNombre } from './tipos.js';

export interface CierreDePeriodo {
  readonly usuarioId: string;
  readonly periodoId: string;
  readonly calcularMovimientos: (saldos: readonly SobreAlCierre[]) => readonly MovimientoPresupuestoBorrador[];
  readonly siguiente: { readonly nombre: string; readonly inicia: string; readonly termina: string };
}

export interface ResultadoDelCierre {
  readonly movimientos: number;
  readonly siguiente: Periodo;
}

export interface PeriodoNuevo {
  readonly usuarioId: string;
  readonly nombre: string;
  readonly inicia: string;
  readonly termina: string;
}

export interface CambiosDePeriodo {
  readonly nombre?: string;
  readonly inicia?: string;
  readonly termina?: string;
}

export interface FechasDelPeriodo {
  readonly primera: string | null;
  readonly ultima: string | null;
}

export interface RepositorioPeriodos {
  buscar(usuarioId: string, periodoId: string): Promise<Periodo | null>;
  buscarQueIncluye(usuarioId: string, fecha: string): Promise<Periodo | null>;
  buscarPrimeroAbiertoDespues(usuarioId: string, fecha: string): Promise<Periodo | null>;
  crear(periodo: PeriodoNuevo): Promise<Periodo>;
  listar(usuarioId: string): Promise<PeriodoConNombre[]>;
  cerrar(cierre: CierreDePeriodo): Promise<ResultadoDelCierre>;
  editar(usuarioId: string, periodoId: string, cambios: CambiosDePeriodo): Promise<PeriodoConNombre>;
  fechasDeMovimientos(usuarioId: string, periodoId: string, desde: string): Promise<FechasDelPeriodo>;
}
