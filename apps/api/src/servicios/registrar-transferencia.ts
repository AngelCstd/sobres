import {
  type Centavos,
  construirTransferencia,
  type MovimientoPresupuestoBorrador,
  presupuestoDeDisposicionDeEfectivo,
  presupuestoDePagoDeTarjeta,
  presupuestoDeTraspasoEntreTarjetas,
  TarjetaSinSobreDePago,
  TransferenciaNoPermitida,
} from '@presupuestos/dominio';
import type { Cuenta, Repositorios, Sobre } from '../repositorios/index.js';
import { exigirCuenta, type PedidoDeDinero, type Registro, registrarOperacion, sobreQueDaDinero } from './comunes.js';

export interface PedidoDeTransferencia extends PedidoDeDinero {
  readonly cuentaOrigenId: string;
  readonly cuentaDestinoId: string;
  readonly monto: Centavos;
  readonly sobreDelFaltanteId: string | null;
}

const CUENTAS_PROPIAS: readonly Cuenta['tipo'][] = ['efectivo', 'tarjeta'];

async function cuentaPropia(repos: Repositorios, usuarioId: string, cuentaId: string): Promise<Cuenta> {
  return exigirCuenta(await repos.cuentas.buscar(usuarioId, cuentaId), CUENTAS_PROPIAS, () => new TransferenciaNoPermitida());
}

async function pagoDe(repos: Repositorios, usuarioId: string, tarjeta: Cuenta): Promise<Sobre> {
  const pago = await repos.sobres.buscarPagoDeTarjeta(usuarioId, tarjeta.id);
  if (pago === null) {
    throw new TarjetaSinSobreDePago();
  }
  return pago;
}

async function sobreDelFaltante(repos: Repositorios, pedido: PedidoDeTransferencia): Promise<string> {
  if (pedido.sobreDelFaltanteId === null) {
    return (await repos.sobres.buscarPorRepartir(pedido.usuarioId)).id;
  }
  return sobreQueDaDinero(repos, pedido.usuarioId, pedido.sobreDelFaltanteId);
}

async function pagarTarjetaConEfectivo(
  repos: Repositorios,
  pedido: PedidoDeTransferencia,
  tarjeta: Cuenta,
): Promise<MovimientoPresupuestoBorrador[]> {
  const pago = await pagoDe(repos, pedido.usuarioId, tarjeta);
  const [disponibleEnElPago, sobreDelFaltanteId] = await Promise.all([
    repos.presupuesto.saldoDeSobre(pedido.usuarioId, pago.id),
    sobreDelFaltante(repos, pedido),
  ]);
  return presupuestoDePagoDeTarjeta({ pagoDeTarjetaId: pago.id, monto: pedido.monto, disponibleEnElPago, sobreDelFaltanteId });
}

async function pagarTarjetaConTarjeta(
  repos: Repositorios,
  pedido: PedidoDeTransferencia,
  laQuePaga: Cuenta,
  laPagada: Cuenta,
): Promise<MovimientoPresupuestoBorrador[]> {
  const [pagoDeLaQuePaga, pagoDeLaPagada] = await Promise.all([
    pagoDe(repos, pedido.usuarioId, laQuePaga),
    pagoDe(repos, pedido.usuarioId, laPagada),
  ]);
  return presupuestoDeTraspasoEntreTarjetas({
    pagoDeLaQuePagaId: pagoDeLaQuePaga.id,
    pagoDeLaPagadaId: pagoDeLaPagada.id,
    monto: pedido.monto,
    disponibleEnElPagoDeLaPagada: await repos.presupuesto.saldoDeSobre(pedido.usuarioId, pagoDeLaPagada.id),
  });
}

async function presupuestoDeLaTransferencia(
  repos: Repositorios,
  pedido: PedidoDeTransferencia,
  origen: Cuenta,
  destino: Cuenta,
): Promise<MovimientoPresupuestoBorrador[]> {
  if (origen.tipo === 'efectivo' && destino.tipo === 'efectivo') {
    return [];
  }
  if (origen.tipo === 'efectivo') {
    return pagarTarjetaConEfectivo(repos, pedido, destino);
  }
  if (destino.tipo === 'tarjeta') {
    return pagarTarjetaConTarjeta(repos, pedido, origen, destino);
  }
  return presupuestoDeDisposicionDeEfectivo({
    porRepartirId: (await repos.sobres.buscarPorRepartir(pedido.usuarioId)).id,
    monto: pedido.monto,
  });
}

export function registrarTransferencia(repos: Repositorios, pedido: PedidoDeTransferencia): Promise<Registro> {
  return registrarOperacion(repos, pedido, 'transferencia', async () => {
    const [origen, destino] = await Promise.all([
      cuentaPropia(repos, pedido.usuarioId, pedido.cuentaOrigenId),
      cuentaPropia(repos, pedido.usuarioId, pedido.cuentaDestinoId),
    ]);
    const movimientos = construirTransferencia({ cuentaOrigenId: origen.id, cuentaDestinoId: destino.id, monto: pedido.monto });
    return { movimientos, movimientosPresupuesto: await presupuestoDeLaTransferencia(repos, pedido, origen, destino) };
  });
}
