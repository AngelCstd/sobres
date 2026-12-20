import { construirPagoDeDeuda, presupuestoDePagoDeDeuda } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { type Registro, sobreQueDaDinero } from './comunes.js';
import { type PedidoConPersona, registrarConPersona } from './con-persona.js';

export interface PedidoDePagoDeDeuda extends PedidoConPersona {
  readonly sobreOrigenId: string;
}

export function pagarDeuda(repos: Repositorios, pedido: PedidoDePagoDeDeuda): Promise<Registro> {
  return registrarConPersona(repos, pedido, 'pago_deuda', async ({ efectivoId, personaId }) => ({
    movimientos: construirPagoDeDeuda({ cuentaOrigenId: efectivoId, cuentaPersonaId: personaId, monto: pedido.monto }),
    movimientosPresupuesto: presupuestoDePagoDeDeuda({
      sobreOrigenId: await sobreQueDaDinero(repos, pedido.usuarioId, pedido.sobreOrigenId),
      monto: pedido.monto,
    }),
  }));
}
