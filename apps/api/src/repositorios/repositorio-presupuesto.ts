import type { Centavos, MovimientoPresupuestoBorrador, SobreAlCierre } from '@presupuestos/dominio';
import type { MovimientoDeSobreGuardado } from './tipos.js';

export interface MovimientosDePresupuestoNuevos {
  readonly usuarioId: string;
  readonly periodoId: string;
  readonly fecha: string;
  readonly movimientos: readonly MovimientoPresupuestoBorrador[];
  readonly claveIdempotencia: string | null;
}

export interface ReversaDeGrupoNueva extends MovimientosDePresupuestoNuevos {
  readonly grupoId: string;
}

export interface RepositorioPresupuesto {
  guardarMovimientos(nuevos: MovimientosDePresupuestoNuevos): Promise<string>;
  saldosHasta(usuarioId: string, periodoId: string): Promise<SobreAlCierre[]>;
  saldoDeSobre(usuarioId: string, sobreId: string): Promise<Centavos>;
  movimientosHasta(usuarioId: string, periodoId: string): Promise<MovimientoDeSobreGuardado[]>;
  movimientosDeSobre(usuarioId: string, sobreId: string): Promise<MovimientoDeSobreGuardado[]>;
  netoDeAhorroPorPeriodo(usuarioId: string): Promise<Map<string, bigint>>;
  revertirGrupo(reversa: ReversaDeGrupoNueva): Promise<string>;
}
