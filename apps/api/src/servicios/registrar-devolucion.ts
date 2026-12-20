import {
  type Centavos,
  CategoriaNoEstaEnElGasto,
  construirDevolucion,
  exigirQueQuedePorDevolver,
  FaltaCategoriaDeLaDevolucion,
  type MovimientoBorrador,
  presupuestoDeDevolucion,
  SobreNoEstaEnElGasto,
  SoloSeDevuelveUnGasto,
  TarjetaSinSobreDePago,
  TransaccionNoEncontrada,
  TransaccionYaRevertida,
} from '@presupuestos/dominio';
import type { Cuenta, OperacionGuardada, Repositorios } from '../repositorios/index.js';
import { type PedidoDeDinero, type Registro, registrarOperacion } from './comunes.js';

export interface PedidoDeDevolucion extends Omit<PedidoDeDinero, 'descripcion'> {
  readonly descripcion: string | null;
  readonly transaccionId: string;
  readonly sobreId: string;
  readonly categoriaId: string | null;
  readonly monto: Centavos;
}

const CLASES_QUE_SE_DEVUELVEN: readonly OperacionGuardada['clase'][] = ['gasto', 'pago_dividido'];

async function gastoVigente(repos: Repositorios, pedido: PedidoDeDevolucion): Promise<OperacionGuardada> {
  const original = await repos.operaciones.leer(pedido.usuarioId, pedido.transaccionId);
  if (original === null) {
    throw new TransaccionNoEncontrada();
  }
  if (!CLASES_QUE_SE_DEVUELVEN.includes(original.clase)) {
    throw new SoloSeDevuelveUnGasto();
  }
  if (original.revertida) {
    throw new TransaccionYaRevertida();
  }
  return original;
}

async function cuentasDe(repos: Repositorios, usuarioId: string, movimientos: readonly MovimientoBorrador[]): Promise<Cuenta[]> {
  const cuentas = await Promise.all(movimientos.map((movimiento) => repos.cuentas.buscar(usuarioId, movimiento.cuentaId)));
  return cuentas.filter((cuenta): cuenta is Cuenta => cuenta !== null);
}

function cuentaQuePago(original: OperacionGuardada, cuentas: readonly Cuenta[]): Cuenta {
  const pagadora = cuentas.find((cuenta) =>
    original.movimientos.some((movimiento) => movimiento.cuentaId === cuenta.id && movimiento.monto < 0n),
  );
  if (pagadora === undefined) {
    throw new SoloSeDevuelveUnGasto();
  }
  return pagadora;
}

function categoriaDeLaDevolucion(pedido: PedidoDeDevolucion, cuentas: readonly Cuenta[]): string {
  const categorias = cuentas.filter((cuenta) => cuenta.tipo === 'gasto').map((cuenta) => cuenta.id);
  if (pedido.categoriaId !== null) {
    if (!categorias.includes(pedido.categoriaId)) {
      throw new CategoriaNoEstaEnElGasto();
    }
    return pedido.categoriaId;
  }
  const [unica, ...otras] = categorias;
  if (unica === undefined || otras.length > 0) {
    throw new FaltaCategoriaDeLaDevolucion();
  }
  return unica;
}

function exigirSobreDelGasto(original: OperacionGuardada, sobreId: string): void {
  if (!original.movimientosPresupuesto.some((linea) => linea.sobreId === sobreId && linea.clase === 'gasto' && linea.monto < 0n)) {
    throw new SobreNoEstaEnElGasto();
  }
}

async function pagoDeTarjetaDe(repos: Repositorios, usuarioId: string, pagadora: Cuenta): Promise<string | null> {
  if (pagadora.tipo !== 'tarjeta') {
    return null;
  }
  const pago = await repos.sobres.buscarPagoDeTarjeta(usuarioId, pagadora.id);
  if (pago === null) {
    throw new TarjetaSinSobreDePago();
  }
  return pago.id;
}

export function registrarDevolucion(repos: Repositorios, pedido: PedidoDeDevolucion): Promise<Registro> {
  return registrarOperacion(repos, { ...pedido, descripcion: pedido.descripcion ?? 'Devolución' }, 'devolucion', async () => {
    const original = await gastoVigente(repos, pedido);
    const [cuentas, devuelto] = await Promise.all([
      cuentasDe(repos, pedido.usuarioId, original.movimientos),
      repos.operaciones.loDevuelto(pedido.usuarioId, pedido.transaccionId),
    ]);
    const pagadora = cuentaQuePago(original, cuentas);
    const categoriaId = categoriaDeLaDevolucion(pedido, cuentas);
    exigirSobreDelGasto(original, pedido.sobreId);
    exigirQueQuedePorDevolver({ original, devuelto, sobreId: pedido.sobreId, categoriaId, monto: pedido.monto });
    return {
      movimientos: construirDevolucion({ categoriaId, cuentaQuePagoId: pagadora.id, monto: pedido.monto }),
      movimientosPresupuesto: presupuestoDeDevolucion({
        sobreId: pedido.sobreId,
        monto: pedido.monto,
        pagoDeTarjetaId: await pagoDeTarjetaDe(repos, pedido.usuarioId, pagadora),
      }),
      relacionadaId: pedido.transaccionId,
      descripcion: pedido.descripcion ?? `Devolución: ${original.descripcion}`,
    };
  });
}
