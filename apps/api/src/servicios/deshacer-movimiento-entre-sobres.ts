import {
  MovimientoEntreSobresNoEncontrado,
  MovimientoEntreSobresYaDeshecho,
  revertirPresupuesto,
  SoloSeCorrigeElPeriodoAbierto,
} from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';

export interface PedidoParaDeshacerEntreSobres {
  readonly usuarioId: string;
  readonly grupoId: string;
  readonly claveIdempotencia: string | null;
}

export async function deshacerMovimientoEntreSobres(
  repos: Repositorios,
  pedido: PedidoParaDeshacerEntreSobres,
): Promise<{ grupoId: string }> {
  const grupo = await repos.historial.grupoDeSobres(pedido.usuarioId, pedido.grupoId);
  if (grupo === null) {
    throw new MovimientoEntreSobresNoEncontrado();
  }
  if (grupo.deshecha && pedido.claveIdempotencia === null) {
    throw new MovimientoEntreSobresYaDeshecho();
  }
  const [periodo, hoy] = await Promise.all([
    repos.periodos.buscar(pedido.usuarioId, grupo.periodoId),
    repos.perfiles.hoy(pedido.usuarioId),
  ]);
  if (periodo === null || periodo.cerrado) {
    throw new SoloSeCorrigeElPeriodoAbierto();
  }
  const clase = grupo.clase === 'mover' ? 'mover' : 'asignacion';
  const grupoId = await repos.presupuesto.revertirGrupo({
    usuarioId: pedido.usuarioId,
    grupoId: grupo.id,
    periodoId: periodo.id,
    fecha: hoy > periodo.termina ? periodo.termina : hoy,
    claveIdempotencia: pedido.claveIdempotencia,
    movimientos: revertirPresupuesto(grupo.sobres.map((linea) => ({ sobreId: linea.sobreId, monto: linea.monto, clase }))),
  });
  return { grupoId };
}
