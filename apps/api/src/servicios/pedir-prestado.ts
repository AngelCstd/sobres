import { construirDeuda, presupuestoDeDeuda } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import type { Registro } from './comunes.js';
import { type PedidoConPersona, registrarConPersona } from './con-persona.js';

export function pedirPrestado(repos: Repositorios, pedido: PedidoConPersona): Promise<Registro> {
  return registrarConPersona(repos, pedido, 'deuda', async ({ efectivoId, personaId }) => ({
    movimientos: construirDeuda({ cuentaPersonaId: personaId, cuentaDestinoId: efectivoId, monto: pedido.monto }),
    movimientosPresupuesto: presupuestoDeDeuda({
      porRepartirId: (await repos.sobres.buscarPorRepartir(pedido.usuarioId)).id,
      monto: pedido.monto,
    }),
  }));
}
