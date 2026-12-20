import { type Centavos, moverEntreSobres as movimientosEntreSobres, PagoDeTarjetaNoSeMueve } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { exigirSobreExistente, fechaDelPedido, periodoAbiertoDe } from './comunes.js';

export interface PedidoDeMovimientoEntreSobres {
  readonly usuarioId: string;
  readonly sobreOrigenId: string;
  readonly sobreDestinoId: string;
  readonly monto: Centavos;
  readonly fecha: string | null;
  readonly claveIdempotencia: string | null;
}

export async function moverEntreSobres(
  repos: Repositorios,
  pedido: PedidoDeMovimientoEntreSobres,
): Promise<{ grupoId: string }> {
  const fecha = await fechaDelPedido(repos, pedido.usuarioId, pedido.fecha);
  const [periodo, origen, destino] = await Promise.all([
    periodoAbiertoDe(repos, pedido.usuarioId, fecha),
    repos.sobres.buscar(pedido.usuarioId, pedido.sobreOrigenId).then(exigirSobreExistente),
    repos.sobres.buscar(pedido.usuarioId, pedido.sobreDestinoId).then(exigirSobreExistente),
  ]);

  if (origen.tipo === 'pago_tarjeta') {
    throw new PagoDeTarjetaNoSeMueve();
  }
  const grupoId = await repos.presupuesto.guardarMovimientos({
    usuarioId: pedido.usuarioId,
    periodoId: periodo.id,
    fecha,
    claveIdempotencia: pedido.claveIdempotencia,
    movimientos: movimientosEntreSobres({ sobreOrigenId: origen.id, sobreDestinoId: destino.id, monto: pedido.monto }),
  });
  return { grupoId };
}
