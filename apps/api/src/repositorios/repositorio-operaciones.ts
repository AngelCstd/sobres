import type { LoYaDevuelto, MovimientoBorrador, MovimientoPresupuestoBorrador, TransaccionReciente } from '@presupuestos/dominio';
import type { ClaseTransaccion } from './tipos.js';

export interface OperacionNueva {
  readonly usuarioId: string;
  readonly fecha: string;
  readonly descripcion: string;
  readonly notas: string | null;
  readonly clase: ClaseTransaccion;
  readonly claveIdempotencia: string | null;
  readonly periodoId: string;
  readonly revierteId?: string;
  readonly relacionadaId?: string;
  readonly corrige?: ReversaDeLaCorreccion;
  readonly movimientos: readonly MovimientoBorrador[];
  readonly movimientosPresupuesto: readonly MovimientoPresupuestoBorrador[];
}

export interface ReversaDeLaCorreccion {
  readonly transaccionId: string;
  readonly descripcion: string;
  readonly movimientos: readonly MovimientoBorrador[];
  readonly movimientosPresupuesto: readonly MovimientoPresupuestoBorrador[];
}

export interface OperacionGuardada {
  readonly periodoId: string;
  readonly descripcion: string;
  readonly notas: string | null;
  readonly clase: ClaseTransaccion;
  readonly revertida: boolean;
  readonly conDevoluciones: boolean;
  readonly movimientos: readonly MovimientoBorrador[];
  readonly movimientosPresupuesto: readonly MovimientoPresupuestoBorrador[];
}

export interface OperacionRegistrada {
  readonly transaccionId: string;
  readonly clase: ClaseTransaccion;
  readonly periodoId: string;
  readonly capturaTardia: boolean;
}

export interface RepositorioOperaciones {
  buscarPorClave(usuarioId: string, claveIdempotencia: string): Promise<OperacionRegistrada | null>;
  guardar(operacion: OperacionNueva): Promise<string>;
  leer(usuarioId: string, transaccionId: string): Promise<OperacionGuardada | null>;
  loDevuelto(usuarioId: string, transaccionId: string): Promise<LoYaDevuelto>;
  recientes(usuarioId: string, limite: number): Promise<TransaccionReciente[]>;
}
