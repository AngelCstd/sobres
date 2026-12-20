import {
  type Centavos,
  construirIngreso,
  CuentaNoEsDeIngreso,
  CuentaNoEsEfectivo,
  presupuestoDeIngreso,
} from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { exigirCuenta, type PedidoDeDinero, type Registro, registrarOperacion } from './comunes.js';

export interface PedidoDeIngreso extends PedidoDeDinero {
  readonly fuenteId: string;
  readonly cuentaDestinoId: string;
  readonly monto: Centavos;
}

export function registrarIngreso(repos: Repositorios, pedido: PedidoDeIngreso): Promise<Registro> {
  return registrarOperacion(repos, pedido, 'ingreso', async () => {
    const [fuente, destino, porRepartir] = await Promise.all([
      repos.cuentas
        .buscar(pedido.usuarioId, pedido.fuenteId)
        .then((cuenta) => exigirCuenta(cuenta, ['ingreso'], () => new CuentaNoEsDeIngreso())),
      repos.cuentas
        .buscar(pedido.usuarioId, pedido.cuentaDestinoId)
        .then((cuenta) => exigirCuenta(cuenta, ['efectivo'], () => new CuentaNoEsEfectivo())),
      repos.sobres.buscarPorRepartir(pedido.usuarioId),
    ]);
    return {
      movimientos: construirIngreso({ fuenteIngresoId: fuente.id, cuentaDestinoId: destino.id, monto: pedido.monto }),
      movimientosPresupuesto: presupuestoDeIngreso({ porRepartirId: porRepartir.id, monto: pedido.monto }),
    };
  });
}
