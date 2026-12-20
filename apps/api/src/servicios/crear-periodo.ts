import {
  HayUnPeriodoAbierto,
  nombrePorDefecto,
  PeriodoNoContiguo,
  PeriodosSeSolapan,
  seSolapan,
  sigueAlAnterior,
  terminoSugerido,
  validarRango,
} from '@presupuestos/dominio';
import type { Periodo, Repositorios } from '../repositorios/index.js';

export interface PedidoDePeriodo {
  readonly usuarioId: string;
  readonly inicia: string;
  readonly termina: string | null;
  readonly nombre: string | null;
}

export async function crearPeriodo(repos: Repositorios, pedido: PedidoDePeriodo): Promise<Periodo> {
  const [existentes, diaDePago] = await Promise.all([
    repos.periodos.listar(pedido.usuarioId),
    repos.perfiles.diaDePago(pedido.usuarioId),
  ]);
  const rango = { inicia: pedido.inicia, termina: pedido.termina ?? terminoSugerido(pedido.inicia, diaDePago) };
  validarRango(rango);
  if (existentes.some((existente) => seSolapan(existente, rango))) {
    throw new PeriodosSeSolapan();
  }
  if (existentes.some((existente) => !existente.cerrado)) {
    throw new HayUnPeriodoAbierto();
  }
  const ultimo = existentes.at(-1);
  if (ultimo !== undefined && !sigueAlAnterior(rango.inicia, ultimo.termina)) {
    throw new PeriodoNoContiguo();
  }
  return repos.periodos.crear({
    usuarioId: pedido.usuarioId,
    nombre: pedido.nombre ?? nombrePorDefecto(rango.inicia),
    ...rango,
  });
}
