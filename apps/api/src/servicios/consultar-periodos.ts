import type { PeriodoConNombre, Repositorios } from '../repositorios/index.js';

export function consultarPeriodos(repos: Repositorios, usuarioId: string): Promise<PeriodoConNombre[]> {
  return repos.periodos.listar(usuarioId);
}
