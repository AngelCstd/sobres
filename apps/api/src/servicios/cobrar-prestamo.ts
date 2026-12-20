import { construirCobroDePrestamo, presupuestoDeCobro } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import type { Registro } from './comunes.js';
import { type PedidoConPersona, registrarConPersona } from './con-persona.js';

export function cobrarPrestamo(repos: Repositorios, pedido: PedidoConPersona): Promise<Registro> {
  return registrarConPersona(repos, pedido, 'cobro', async ({ efectivoId, personaId }) => ({
    movimientos: construirCobroDePrestamo({ cuentaPersonaId: personaId, cuentaDestinoId: efectivoId, monto: pedido.monto }),
    movimientosPresupuesto: presupuestoDeCobro({
      porRepartirId: (await repos.sobres.buscarPorRepartir(pedido.usuarioId)).id,
      monto: pedido.monto,
    }),
  }));
}
