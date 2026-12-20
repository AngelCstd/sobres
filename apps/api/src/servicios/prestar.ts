import type { Centavos } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import type { PedidoDeDinero, Registro } from './comunes.js';
import { registrarPago } from './registrar-pago.js';

export interface PedidoDePrestamo extends PedidoDeDinero {
  readonly cuentaOrigenId: string;
  readonly cuentaPersonaId: string;
  readonly sobreOrigenId: string | null;
  readonly monto: Centavos;
}

export function prestar(repos: Repositorios, pedido: PedidoDePrestamo): Promise<Registro> {
  const { cuentaPersonaId, sobreOrigenId, monto, ...resto } = pedido;
  return registrarPago(
    repos,
    { ...resto, total: monto, partes: [{ tipo: 'prestamo', monto, sobreId: sobreOrigenId, cuentaPersonaId, notas: null }] },
    'prestamo',
  );
}
