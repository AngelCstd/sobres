import {
  type Centavos,
  centavos,
  construirSaldoInicial,
  CuentaNoAdmiteSaldoInicial,
  presupuestoDeSaldoInicial,
} from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { exigirCuenta, type PedidoDeDinero, type Registro, registrarOperacion } from './comunes.js';

export interface SaldoDeCuenta {
  readonly cuentaId: string;
  readonly monto: Centavos;
}

export interface PedidoDeSaldoInicial extends PedidoDeDinero {
  readonly saldos: readonly SaldoDeCuenta[];
}

export function registrarSaldoInicial(repos: Repositorios, pedido: PedidoDeSaldoInicial): Promise<Registro> {
  return registrarOperacion(repos, pedido, 'saldo_inicial', async () => {
    const [cuentas, capital, porRepartir] = await Promise.all([
      Promise.all(
        pedido.saldos.map((saldo) =>
          repos.cuentas
            .buscar(pedido.usuarioId, saldo.cuentaId)
            .then((cuenta) =>
              exigirCuenta(cuenta, ['efectivo', 'tarjeta', 'persona'], () => new CuentaNoAdmiteSaldoInicial()),
            ),
        ),
      ),
      repos.cuentas.buscarDeSistema(pedido.usuarioId, 'capital'),
      repos.sobres.buscarPorRepartir(pedido.usuarioId),
    ]);
    const deEfectivo = new Set(cuentas.filter((cuenta) => cuenta.tipo === 'efectivo').map((cuenta) => cuenta.id));
    const efectivoInicial = pedido.saldos
      .filter((saldo) => deEfectivo.has(saldo.cuentaId))
      .reduce<bigint>((suma, saldo) => suma + saldo.monto, 0n);
    return {
      movimientos: construirSaldoInicial({ saldos: pedido.saldos, cuentaCapitalId: capital.id }),
      movimientosPresupuesto: presupuestoDeSaldoInicial({
        porRepartirId: porRepartir.id,
        efectivoInicial: centavos(efectivoInicial),
      }),
    };
  });
}
