import {
  type Centavos,
  construirPagoDividido,
  CuentaNoEsCategoriaDeGasto,
  CuentaNoEsPersona,
  CuentaNoPuedePagar,
  type MovimientoBorrador,
  presupuestoDePagoDividido,
  type SalidaDeUnPago,
  SobreNoAdmiteGastos,
  SobreNoPuedeDarDinero,
  TarjetaSinSobreDePago,
} from '@presupuestos/dominio';
import type { ClaseTransaccion, Cuenta, Repositorios } from '../repositorios/index.js';
import { exigirCuenta, exigirSobre, type PedidoDeDinero, type Registro, registrarOperacion } from './comunes.js';

export interface ParteDeGasto {
  readonly tipo: 'gasto';
  readonly monto: Centavos;
  readonly sobreId: string;
  readonly categoriaId: string | null;
  readonly notas: string | null;
}

export interface ParteDePrestamo {
  readonly tipo: 'prestamo';
  readonly monto: Centavos;
  readonly sobreId: string | null;
  readonly cuentaPersonaId: string;
  readonly notas: string | null;
}

export type ParteDelPago = ParteDeGasto | ParteDePrestamo;

export interface PedidoDePago extends PedidoDeDinero {
  readonly cuentaOrigenId: string;
  readonly total: Centavos;
  readonly partes: readonly ParteDelPago[];
}

interface ParteResuelta {
  readonly destino: MovimientoBorrador;
  readonly salida: SalidaDeUnPago;
}

function destinoDeLaParte(cuentaId: string, parte: ParteDelPago): MovimientoBorrador {
  return parte.notas === null ? { cuentaId, monto: parte.monto } : { cuentaId, monto: parte.monto, notas: parte.notas };
}

async function cuentaDeLaCategoria(repos: Repositorios, usuarioId: string, categoriaId: string | null): Promise<Cuenta> {
  if (categoriaId === null) {
    return repos.cuentas.buscarDeSistema(usuarioId, 'sin_categoria');
  }
  return exigirCuenta(await repos.cuentas.buscar(usuarioId, categoriaId), ['gasto'], () => new CuentaNoEsCategoriaDeGasto());
}

async function resolverGasto(repos: Repositorios, usuarioId: string, parte: ParteDeGasto): Promise<ParteResuelta> {
  const [sobre, categoria] = await Promise.all([
    repos.sobres
      .buscar(usuarioId, parte.sobreId)
      .then((encontrado) => exigirSobre(encontrado, ['gasto', 'ahorro'], () => new SobreNoAdmiteGastos())),
    cuentaDeLaCategoria(repos, usuarioId, parte.categoriaId),
  ]);
  return { destino: destinoDeLaParte(categoria.id, parte), salida: { sobreId: sobre.id, monto: parte.monto, clase: 'gasto' } };
}

async function sobreDelPrestamo(repos: Repositorios, usuarioId: string, sobreId: string | null): Promise<string | null> {
  if (sobreId === null) {
    return null;
  }
  const sobre = exigirSobre(
    await repos.sobres.buscar(usuarioId, sobreId),
    ['por_repartir', 'gasto', 'ahorro'],
    () => new SobreNoPuedeDarDinero(),
  );
  return sobre.id;
}

async function resolverPrestamo(repos: Repositorios, usuarioId: string, parte: ParteDePrestamo): Promise<ParteResuelta> {
  const [sobreId, persona] = await Promise.all([
    sobreDelPrestamo(repos, usuarioId, parte.sobreId),
    repos.cuentas
      .buscar(usuarioId, parte.cuentaPersonaId)
      .then((encontrada) => exigirCuenta(encontrada, ['persona'], () => new CuentaNoEsPersona())),
  ]);
  return { destino: destinoDeLaParte(persona.id, parte), salida: { sobreId, monto: parte.monto, clase: 'prestamo' } };
}

function resolverParte(repos: Repositorios, usuarioId: string, parte: ParteDelPago): Promise<ParteResuelta> {
  return parte.tipo === 'gasto' ? resolverGasto(repos, usuarioId, parte) : resolverPrestamo(repos, usuarioId, parte);
}

async function pagoDeTarjetaDe(repos: Repositorios, usuarioId: string, cuenta: Cuenta): Promise<string | null> {
  if (cuenta.tipo !== 'tarjeta') {
    return null;
  }
  const pagoDeTarjeta = await repos.sobres.buscarPagoDeTarjeta(usuarioId, cuenta.id);
  if (pagoDeTarjeta === null) {
    throw new TarjetaSinSobreDePago();
  }
  return pagoDeTarjeta.id;
}

export function registrarPago(repos: Repositorios, pedido: PedidoDePago, clase: ClaseTransaccion): Promise<Registro> {
  return registrarOperacion(repos, pedido, clase, async () => {
    const [cuenta, partes] = await Promise.all([
      repos.cuentas
        .buscar(pedido.usuarioId, pedido.cuentaOrigenId)
        .then((encontrada) => exigirCuenta(encontrada, ['efectivo', 'tarjeta'], () => new CuentaNoPuedePagar())),
      Promise.all(pedido.partes.map((parte) => resolverParte(repos, pedido.usuarioId, parte))),
    ]);
    const pagoDeTarjetaId = await pagoDeTarjetaDe(repos, pedido.usuarioId, cuenta);
    return {
      movimientos: construirPagoDividido({
        cuentaOrigenId: cuenta.id,
        total: pedido.total,
        destinos: partes.map((parte) => parte.destino),
      }),
      movimientosPresupuesto: presupuestoDePagoDividido({
        salidas: partes.map((parte) => parte.salida),
        pagoDeTarjetaId,
      }),
    };
  });
}
