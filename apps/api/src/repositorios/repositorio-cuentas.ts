import type { Centavos, ColorDeCategoria, DiasDeTarjeta } from '@presupuestos/dominio';
import type { CuentaDeSistemaBuscada } from './cuentas-de-sistema.js';
import type {
  CambiosDeCuenta,
  CategoriaConGasto,
  Cuenta,
  CuentaConSaldo,
  CuentaEditable,
  MovimientoDeCuenta,
  OpcionesDeLista,
  TipoCuenta,
  TipoCuentaPropia,
} from './tipos.js';

export interface CuentaNueva {
  readonly usuarioId: string;
  readonly nombre: string;
  readonly tipo: TipoCuentaPropia;
  readonly diaDeCorte?: number | null;
  readonly diaLimite?: number | null;
  readonly color?: ColorDeCategoria | null;
  readonly icono?: string | null;
  readonly esInversion?: boolean;
  readonly oculta?: boolean;
}

export interface RepositorioCuentas {
  buscar(usuarioId: string, cuentaId: string): Promise<Cuenta | null>;
  buscarDeSistema(usuarioId: string, cuenta: CuentaDeSistemaBuscada): Promise<Cuenta>;
  crear(cuenta: CuentaNueva): Promise<Cuenta>;
  buscarOCrearPorNombre(usuarioId: string, tipo: 'ingreso' | 'gasto', nombre: string): Promise<Cuenta>;
  listar(usuarioId: string, opciones?: OpcionesDeLista): Promise<CuentaConSaldo[]>;
  buscarAunqueArchivada(usuarioId: string, cuentaId: string): Promise<CuentaEditable | null>;
  editar(usuarioId: string, cuentaId: string, cambios: CambiosDeCuenta): Promise<void>;
  eliminar(usuarioId: string, cuentaId: string): Promise<void>;
  cambiarDiasDeTarjeta(usuarioId: string, cuentaId: string, dias: DiasDeTarjeta): Promise<void>;
  movimientos(usuarioId: string, cuentaId: string): Promise<MovimientoDeCuenta[]>;
  gastadoPorCategoria(usuarioId: string, periodoId: string): Promise<CategoriaConGasto[]>;
  movidoPorCuentaEnPeriodo(usuarioId: string, periodoId: string, tipos: readonly TipoCuenta[]): Promise<ReadonlyMap<string, Centavos>>;
  movidoEnPeriodo(usuarioId: string, periodoId: string, tipos: readonly TipoCuenta[]): Promise<Centavos>;
}
