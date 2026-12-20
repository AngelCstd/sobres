import { CuentaNoEncontrada } from '@presupuestos/dominio';
import type { MovimientoDeCuenta, Repositorios } from '../repositorios/index.js';

export async function consultarMovimientosDeCuenta(
  repos: Repositorios,
  usuarioId: string,
  cuentaId: string,
): Promise<MovimientoDeCuenta[]> {
  if ((await repos.cuentas.buscar(usuarioId, cuentaId)) === null) {
    throw new CuentaNoEncontrada();
  }
  return repos.cuentas.movimientos(usuarioId, cuentaId);
}
