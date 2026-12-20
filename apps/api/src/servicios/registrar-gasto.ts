import type { Centavos } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import type { PedidoDeDinero, Registro } from './comunes.js';
import { registrarPago } from './registrar-pago.js';

export interface PedidoDeGasto extends PedidoDeDinero {
  readonly cuentaOrigenId: string;
  readonly sobreId: string;
  readonly categoriaId: string | null;
  readonly monto: Centavos;
}

export function registrarGasto(repos: Repositorios, pedido: PedidoDeGasto): Promise<Registro> {
  const { sobreId, categoriaId, monto, ...resto } = pedido;
  return registrarPago(repos, { ...resto, total: monto, partes: [{ tipo: 'gasto', monto, sobreId, categoriaId, notas: null }] }, 'gasto');
}
