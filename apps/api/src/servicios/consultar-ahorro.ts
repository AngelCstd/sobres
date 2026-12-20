import { type AhorroDelPeriodo, ahorroPorPeriodo } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';

export async function consultarAhorroDePeriodos(repos: Repositorios, usuarioId: string): Promise<AhorroDelPeriodo[]> {
  const [periodos, netos] = await Promise.all([
    repos.periodos.listar(usuarioId),
    repos.presupuesto.netoDeAhorroPorPeriodo(usuarioId),
  ]);
  return ahorroPorPeriodo(periodos, netos);
}
