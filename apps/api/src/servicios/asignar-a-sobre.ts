import { asignarASobre as movimientosDeAsignacion, type Centavos } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { exigirSobreExistente, fechaDelPedido, periodoAbiertoDe } from './comunes.js';

export interface PedidoDeAsignacion {
  readonly usuarioId: string;
  readonly sobreId: string;
  readonly monto: Centavos;
  readonly fecha: string | null;
  readonly claveIdempotencia: string | null;
}

export async function asignarASobre(repos: Repositorios, pedido: PedidoDeAsignacion): Promise<{ grupoId: string }> {
  const fecha = await fechaDelPedido(repos, pedido.usuarioId, pedido.fecha);
  const [periodo, sobre, porRepartir] = await Promise.all([
    periodoAbiertoDe(repos, pedido.usuarioId, fecha),
    repos.sobres.buscar(pedido.usuarioId, pedido.sobreId).then(exigirSobreExistente),
    repos.sobres.buscarPorRepartir(pedido.usuarioId),
  ]);

  const grupoId = await repos.presupuesto.guardarMovimientos({
    usuarioId: pedido.usuarioId,
    periodoId: periodo.id,
    fecha,
    claveIdempotencia: pedido.claveIdempotencia,
    movimientos: movimientosDeAsignacion({ porRepartirId: porRepartir.id, sobreId: sobre.id, monto: pedido.monto }),
  });
  return { grupoId };
}
