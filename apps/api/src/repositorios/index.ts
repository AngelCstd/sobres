import type { RepositorioCuentas } from './repositorio-cuentas.js';
import type { RepositorioHistorial } from './repositorio-historial.js';
import type { RepositorioOperaciones } from './repositorio-operaciones.js';
import type { RepositorioPerfiles } from './repositorio-perfiles.js';
import type { RepositorioPeriodos } from './repositorio-periodos.js';
import type { RepositorioPresupuesto } from './repositorio-presupuesto.js';
import type { RepositorioSobres } from './repositorio-sobres.js';

export type { CuentaNueva, RepositorioCuentas } from './repositorio-cuentas.js';
export type {
  CursorDelHistorial,
  EntradaDelHistorial,
  FiltroDelHistorial,
  RepositorioHistorial,
} from './repositorio-historial.js';
export type {
  OperacionGuardada,
  OperacionNueva,
  OperacionRegistrada,
  ReversaDeLaCorreccion,
  RepositorioOperaciones,
} from './repositorio-operaciones.js';
export type { RepositorioPerfiles } from './repositorio-perfiles.js';
export type { CambiosDePeriodo, CierreDePeriodo, FechasDelPeriodo, PeriodoNuevo, RepositorioPeriodos } from './repositorio-periodos.js';
export type { MovimientosDePresupuestoNuevos, RepositorioPresupuesto, ReversaDeGrupoNueva } from './repositorio-presupuesto.js';
export type { RepositorioSobres, SobreNuevo } from './repositorio-sobres.js';
export type * from './tipos.js';
export type { CuentaDeSistemaBuscada } from './cuentas-de-sistema.js';

export interface Repositorios {
  readonly cuentas: RepositorioCuentas;
  readonly sobres: RepositorioSobres;
  readonly periodos: RepositorioPeriodos;
  readonly operaciones: RepositorioOperaciones;
  readonly presupuesto: RepositorioPresupuesto;
  readonly perfiles: RepositorioPerfiles;
  readonly historial: RepositorioHistorial;
}
