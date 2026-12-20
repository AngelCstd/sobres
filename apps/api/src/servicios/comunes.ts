import {
  ClaveDeIdempotenciaReusada,
  CuentaNoEncontrada,
  type ErrorDominio,
  type MovimientoBorrador,
  type MovimientoPresupuestoBorrador,
  PeriodoCerrado,
  PeriodoVencido,
  SinPeriodoParaLaFecha,
  SobreNoEncontrado,
  SobreNoPuedeDarDinero,
  validarFecha,
} from '@presupuestos/dominio';
import type { ClaseTransaccion, Cuenta, Periodo, Repositorios, ReversaDeLaCorreccion, Sobre } from '../repositorios/index.js';

export function exigirCuenta(
  cuenta: Cuenta | null,
  tiposPermitidos: readonly Cuenta['tipo'][],
  siNoEs: () => ErrorDominio,
): Cuenta {
  if (cuenta === null) {
    throw new CuentaNoEncontrada();
  }
  if (!tiposPermitidos.includes(cuenta.tipo)) {
    throw siNoEs();
  }
  return cuenta;
}

export function exigirSobre(
  sobre: Sobre | null,
  tiposPermitidos: readonly Sobre['tipo'][],
  siNoEs: () => ErrorDominio,
): Sobre {
  if (sobre === null) {
    throw new SobreNoEncontrado();
  }
  if (!tiposPermitidos.includes(sobre.tipo)) {
    throw siNoEs();
  }
  return sobre;
}

export function exigirSobreExistente(sobre: Sobre | null): Sobre {
  if (sobre === null) {
    throw new SobreNoEncontrado();
  }
  return sobre;
}

export function fechaDelPedido(repos: Repositorios, usuarioId: string, fecha: string | null): Promise<string> {
  return fecha === null ? repos.perfiles.hoy(usuarioId) : Promise.resolve(fecha);
}

async function sinPeriodoPara(repos: Repositorios, usuarioId: string, fecha: string): Promise<ErrorDominio> {
  const periodos = await repos.periodos.listar(usuarioId);
  const abierto = periodos.find((periodo) => !periodo.cerrado);
  return abierto !== undefined && abierto.termina < fecha ? new PeriodoVencido() : new SinPeriodoParaLaFecha();
}

export async function periodoAbiertoDe(repos: Repositorios, usuarioId: string, fecha: string): Promise<Periodo> {
  validarFecha(fecha);
  const periodo = await repos.periodos.buscarQueIncluye(usuarioId, fecha);
  if (periodo === null) {
    throw await sinPeriodoPara(repos, usuarioId, fecha);
  }
  if (periodo.cerrado) {
    throw new PeriodoCerrado();
  }
  return periodo;
}

export interface DestinoDelRegistro {
  readonly periodo: Periodo;
  readonly capturaTardia: boolean;
}

export async function periodoParaRegistrar(
  repos: Repositorios,
  usuarioId: string,
  fecha: string,
): Promise<DestinoDelRegistro> {
  validarFecha(fecha);
  const periodo = await repos.periodos.buscarQueIncluye(usuarioId, fecha);
  if (periodo === null) {
    throw await sinPeriodoPara(repos, usuarioId, fecha);
  }
  if (!periodo.cerrado) {
    return { periodo, capturaTardia: false };
  }
  const siguiente = await repos.periodos.buscarPrimeroAbiertoDespues(usuarioId, periodo.termina);
  if (siguiente === null) {
    throw new PeriodoCerrado();
  }
  return { periodo: siguiente, capturaTardia: true };
}

export interface PedidoDeDinero {
  readonly usuarioId: string;
  readonly fecha: string | null;
  readonly descripcion: string;
  readonly notas: string | null;
  readonly claveIdempotencia: string | null;
  readonly corrige?: ReversaDeLaCorreccion;
}

export interface Registro {
  readonly transaccionId: string;
  readonly periodoId: string;
  readonly capturaTardia: boolean;
}

export interface PartesDeLaOperacion {
  readonly movimientos: readonly MovimientoBorrador[];
  readonly movimientosPresupuesto: readonly MovimientoPresupuestoBorrador[];
  readonly revierteId?: string;
  readonly relacionadaId?: string;
  readonly descripcion?: string;
}

export async function registrarOperacion(
  repos: Repositorios,
  pedido: PedidoDeDinero,
  clase: ClaseTransaccion,
  armar: () => Promise<PartesDeLaOperacion>,
): Promise<Registro> {
  if (pedido.claveIdempotencia !== null) {
    const previa = await repos.operaciones.buscarPorClave(pedido.usuarioId, pedido.claveIdempotencia);
    if (previa !== null) {
      if (previa.clase !== clase) {
        throw new ClaveDeIdempotenciaReusada();
      }
      return { transaccionId: previa.transaccionId, periodoId: previa.periodoId, capturaTardia: previa.capturaTardia };
    }
  }
  const fecha = await fechaDelPedido(repos, pedido.usuarioId, pedido.fecha);
  const [primerDestino, partes] = await Promise.all([periodoParaRegistrar(repos, pedido.usuarioId, fecha), armar()]);
  const guardarEn = async (destino: DestinoDelRegistro): Promise<Registro> => {
    const transaccionId = await repos.operaciones.guardar({
      usuarioId: pedido.usuarioId,
      fecha,
      descripcion: partes.descripcion ?? pedido.descripcion,
      notas: pedido.notas,
      clase,
      claveIdempotencia: pedido.claveIdempotencia,
      periodoId: destino.periodo.id,
      movimientos: partes.movimientos,
      movimientosPresupuesto: partes.movimientosPresupuesto,
      ...(partes.revierteId === undefined ? {} : { revierteId: partes.revierteId }),
      ...(partes.relacionadaId === undefined ? {} : { relacionadaId: partes.relacionadaId }),
      ...(pedido.corrige === undefined ? {} : { corrige: pedido.corrige }),
    });
    return { transaccionId, periodoId: destino.periodo.id, capturaTardia: destino.capturaTardia };
  };
  try {
    return await guardarEn(primerDestino);
  } catch (error) {
    if (!(error instanceof PeriodoCerrado)) {
      throw error;
    }
    return guardarEn(await periodoParaRegistrar(repos, pedido.usuarioId, fecha));
  }
}

export async function sobreQueDaDinero(repos: Repositorios, usuarioId: string, sobreId: string): Promise<string> {
  const sobre = exigirSobre(
    await repos.sobres.buscar(usuarioId, sobreId),
    ['por_repartir', 'gasto', 'ahorro'],
    () => new SobreNoPuedeDarDinero(),
  );
  return sobre.id;
}
