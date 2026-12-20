import { PeriodoNoEncontrado, validarEdicionDeFechas } from '@presupuestos/dominio';
import type { PeriodoConNombre, Repositorios } from '../repositorios/index.js';

export interface PedidoDeEdicionDePeriodo {
  readonly usuarioId: string;
  readonly periodoId: string;
  readonly nombre?: string;
  readonly inicia?: string;
  readonly termina?: string;
}

export async function editarPeriodo(repos: Repositorios, pedido: PedidoDeEdicionDePeriodo): Promise<PeriodoConNombre> {
  const periodos = await repos.periodos.listar(pedido.usuarioId);
  const actual = periodos.find((periodo) => periodo.id === pedido.periodoId);
  if (actual === undefined) {
    throw new PeriodoNoEncontrado();
  }
  const cambiaFechas =
    (pedido.inicia !== undefined && pedido.inicia !== actual.inicia) ||
    (pedido.termina !== undefined && pedido.termina !== actual.termina);
  if (cambiaFechas) {
    validarEdicionDeFechas({
      actual,
      nuevo: { inicia: pedido.inicia ?? actual.inicia, termina: pedido.termina ?? actual.termina },
      terminaElAnterior: periodos.filter((periodo) => periodo.inicia < actual.inicia).at(-1)?.termina ?? null,
      fechasDelPeriodo: await repos.periodos.fechasDeMovimientos(pedido.usuarioId, actual.id, actual.inicia),
    });
  }
  return repos.periodos.editar(pedido.usuarioId, actual.id, {
    ...(pedido.nombre === undefined ? {} : { nombre: pedido.nombre }),
    ...(cambiaFechas && pedido.inicia !== undefined ? { inicia: pedido.inicia } : {}),
    ...(cambiaFechas && pedido.termina !== undefined ? { termina: pedido.termina } : {}),
  });
}
