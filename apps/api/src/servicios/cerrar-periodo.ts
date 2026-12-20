import {
  type Centavos,
  centavos,
  cerrarPeriodo as movimientosDeCierre,
  type DecisionDeNegativo,
  diaSiguiente,
  nombrePorDefecto,
  PeriodoNoContiguo,
  PeriodoNoEncontrado,
  PeriodoYaCerrado,
  periodoSiguiente,
  type RangoDeFechas,
  validarRango,
  vistaPreviaDelCierre,
} from '@presupuestos/dominio';
import type { Periodo, Repositorios } from '../repositorios/index.js';

export interface SiguienteElegido {
  readonly inicia: string | null;
  readonly termina: string;
  readonly nombre: string | null;
}

export interface PedidoDeCierre {
  readonly usuarioId: string;
  readonly periodoId: string;
  readonly decisiones: ReadonlyMap<string, DecisionDeNegativo>;
  readonly siguiente: SiguienteElegido | null;
}

export interface PeriodoSugerido extends RangoDeFechas {
  readonly nombre: string;
}

async function periodoPorCerrar(repos: Repositorios, usuarioId: string, periodoId: string): Promise<Periodo> {
  const periodo = await repos.periodos.buscar(usuarioId, periodoId);
  if (periodo === null) {
    throw new PeriodoNoEncontrado();
  }
  if (periodo.cerrado) {
    throw new PeriodoYaCerrado();
  }
  return periodo;
}

function siguienteDelCierre(periodo: Periodo, diaDePago: number, elegido: SiguienteElegido | null): PeriodoSugerido {
  if (elegido === null) {
    const sugerido = periodoSiguiente(periodo.termina, diaDePago);
    return { ...sugerido, nombre: nombrePorDefecto(sugerido.inicia) };
  }
  const inicia = diaSiguiente(periodo.termina);
  if (elegido.inicia !== null && elegido.inicia !== inicia) {
    throw new PeriodoNoContiguo();
  }
  validarRango({ inicia, termina: elegido.termina });
  return { inicia, termina: elegido.termina, nombre: elegido.nombre ?? nombrePorDefecto(inicia) };
}

export async function cerrarPeriodo(
  repos: Repositorios,
  pedido: PedidoDeCierre,
): Promise<{ movimientos: number; siguientePeriodo: Periodo }> {
  const [periodo, porRepartir, diaDePago] = await Promise.all([
    periodoPorCerrar(repos, pedido.usuarioId, pedido.periodoId),
    repos.sobres.buscarPorRepartir(pedido.usuarioId),
    repos.perfiles.diaDePago(pedido.usuarioId),
  ]);
  const resultado = await repos.periodos.cerrar({
    usuarioId: pedido.usuarioId,
    periodoId: periodo.id,
    calcularMovimientos: (sobres) =>
      movimientosDeCierre({ sobres, porRepartirId: porRepartir.id, decisiones: pedido.decisiones }),
    siguiente: siguienteDelCierre(periodo, diaDePago, pedido.siguiente),
  });
  return { movimientos: resultado.movimientos, siguientePeriodo: resultado.siguiente };
}

export interface SobreDeLaVistaPrevia {
  readonly sobreId: string;
  readonly nombre: string;
  readonly tipo: string;
  readonly monto: Centavos;
}

export interface VistaPreviaParaElFront {
  readonly periodoId: string;
  readonly sobrantes: readonly SobreDeLaVistaPrevia[];
  readonly negativos: readonly SobreDeLaVistaPrevia[];
  readonly porRepartir: Centavos;
  readonly porRepartirConSobrantes: Centavos;
  readonly ahorraste: Centavos;
  readonly siguienteSugerido: PeriodoSugerido;
}

export async function consultarVistaPreviaDelCierre(
  repos: Repositorios,
  usuarioId: string,
  periodoId: string,
): Promise<VistaPreviaParaElFront> {
  const periodo = await periodoPorCerrar(repos, usuarioId, periodoId);
  const [saldos, sobres, diaDePago, ahorro] = await Promise.all([
    repos.presupuesto.saldosHasta(usuarioId, periodo.id),
    repos.sobres.listar(usuarioId, { incluirArchivados: true }),
    repos.perfiles.diaDePago(usuarioId),
    repos.presupuesto.netoDeAhorroPorPeriodo(usuarioId),
  ]);
  const vista = vistaPreviaDelCierre(saldos);
  const conNombre = (sobreId: string, monto: Centavos): SobreDeLaVistaPrevia => {
    const sobre = sobres.find((encontrado) => encontrado.id === sobreId);
    return { sobreId, nombre: sobre?.nombre ?? '', tipo: sobre?.tipo ?? '', monto };
  };
  return {
    periodoId: periodo.id,
    sobrantes: vista.sobrantes.map((sobrante) => conNombre(sobrante.sobreId, sobrante.monto)),
    negativos: vista.negativos.map((negativo) => conNombre(negativo.sobreId, negativo.monto)),
    porRepartir: vista.porRepartir,
    porRepartirConSobrantes: vista.porRepartirConSobrantes,
    ahorraste: centavos(ahorro.get(periodo.id) ?? 0n),
    siguienteSugerido: siguienteDelCierre(periodo, diaDePago, null),
  };
}
