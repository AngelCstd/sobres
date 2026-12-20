import { type Centavos, centavos, negar } from '@presupuestos/dominio';
import type { CuentaConSaldo, OpcionesDeLista, Repositorios } from '../repositorios/index.js';

export interface CuentaConEntrada extends CuentaConSaldo {
  readonly entroEstePeriodo: Centavos | null;
}

export async function consultarCuentas(
  repos: Repositorios,
  usuarioId: string,
  opciones: OpcionesDeLista = {},
): Promise<CuentaConEntrada[]> {
  const [cuentas, periodos] = await Promise.all([repos.cuentas.listar(usuarioId, opciones), repos.periodos.listar(usuarioId)]);
  const abierto = periodos.find((periodo) => !periodo.cerrado);
  const entradas =
    abierto === undefined ? new Map<string, Centavos>() : await repos.cuentas.movidoPorCuentaEnPeriodo(usuarioId, abierto.id, ['ingreso']);
  return cuentas.map((cuenta) => ({
    ...cuenta,
    entroEstePeriodo: cuenta.tipo === 'ingreso' ? negar(entradas.get(cuenta.id) ?? centavos(0n)) : null,
  }));
}
