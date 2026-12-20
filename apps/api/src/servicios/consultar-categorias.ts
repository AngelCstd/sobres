import { PeriodoNoEncontrado } from '@presupuestos/dominio';
import type { CategoriaConGasto, OpcionesDeLista, Repositorios } from '../repositorios/index.js';

function enOrden(a: CategoriaConGasto, b: CategoriaConGasto): number {
  if (a.sinCategoria !== b.sinCategoria) {
    return a.sinCategoria ? 1 : -1;
  }
  return a.nombre.localeCompare(b.nombre, 'es');
}

export async function consultarCategorias(
  repos: Repositorios,
  usuarioId: string,
  periodoId: string,
  opciones: OpcionesDeLista = {},
): Promise<CategoriaConGasto[]> {
  if ((await repos.periodos.buscar(usuarioId, periodoId)) === null) {
    throw new PeriodoNoEncontrado();
  }
  const categorias = await repos.cuentas.gastadoPorCategoria(usuarioId, periodoId);
  return categorias.filter((categoria) => opciones.incluirArchivados === true || !categoria.archivada).sort(enOrden);
}
