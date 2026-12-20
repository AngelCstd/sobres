import { SobreNoEncontrado } from '@presupuestos/dominio';
import type { MovimientoDeSobreGuardado, Repositorios } from '../repositorios/index.js';

export async function consultarMovimientosDeSobre(
  repos: Repositorios,
  usuarioId: string,
  sobreId: string,
): Promise<MovimientoDeSobreGuardado[]> {
  if ((await repos.sobres.buscar(usuarioId, sobreId)) === null) {
    throw new SobreNoEncontrado();
  }
  return repos.presupuesto.movimientosDeSobre(usuarioId, sobreId);
}
