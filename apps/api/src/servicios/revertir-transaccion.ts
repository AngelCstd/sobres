import { construirReversa, revertirPresupuesto } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { type Registro, registrarOperacion } from './comunes.js';
import { exigirCorregible } from './corregir-transaccion.js';

export interface PedidoDeReversa {
  readonly usuarioId: string;
  readonly transaccionId: string;
  readonly fecha: string | null;
  readonly notas: string | null;
  readonly claveIdempotencia: string | null;
}

export async function revertirTransaccion(repos: Repositorios, pedido: PedidoDeReversa): Promise<Registro> {
  const original = await exigirCorregible(repos, pedido.usuarioId, pedido.transaccionId);
  return registrarOperacion(
    repos,
    { ...pedido, descripcion: `Reversa: ${original.descripcion}` },
    'reversa',
    () =>
      Promise.resolve({
        movimientos: construirReversa(original.movimientos),
        movimientosPresupuesto: revertirPresupuesto(original.movimientosPresupuesto),
        revierteId: pedido.transaccionId,
      }),
  );
}
