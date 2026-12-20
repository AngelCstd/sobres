import {
  ClaveDeIdempotenciaReusada,
  CorreccionDeOtroTipo,
  construirReversa,
  NoSeRevierteUnaReversa,
  revertirPresupuesto,
  SoloSeCorrigeElPeriodoAbierto,
  TransaccionConDevoluciones,
  TransaccionNoEncontrada,
  TransaccionYaRevertida,
} from '@presupuestos/dominio';
import type { ClaseTransaccion, OperacionGuardada, Repositorios, ReversaDeLaCorreccion } from '../repositorios/index.js';
import type { Registro } from './comunes.js';

export const TIPOS_DE_CORRECCION = ['gasto', 'pago', 'prestamo', 'ingreso', 'transferencia', 'deuda'] as const;

export type TipoDeCorreccion = (typeof TIPOS_DE_CORRECCION)[number];

const CLASE_DEL_TIPO: Readonly<Record<TipoDeCorreccion, ClaseTransaccion>> = {
  gasto: 'gasto',
  pago: 'pago_dividido',
  prestamo: 'prestamo',
  ingreso: 'ingreso',
  transferencia: 'transferencia',
  deuda: 'deuda',
};

const FAMILIAS: readonly (readonly ClaseTransaccion[])[] = [
  ['gasto', 'pago_dividido', 'prestamo'],
  ['ingreso'],
  ['transferencia'],
  ['deuda'],
];

export interface PedidoDeCorreccion {
  readonly usuarioId: string;
  readonly transaccionId: string;
  readonly tipo: TipoDeCorreccion;
  readonly claveIdempotencia: string | null;
}

export type RegistrarCorreccion = (corrige: ReversaDeLaCorreccion) => Promise<Registro>;

function mismaFamilia(original: ClaseTransaccion, nueva: ClaseTransaccion): boolean {
  return FAMILIAS.some((familia) => familia.includes(original) && familia.includes(nueva));
}

export async function exigirCorregible(repos: Repositorios, usuarioId: string, transaccionId: string): Promise<OperacionGuardada> {
  const original = await repos.operaciones.leer(usuarioId, transaccionId);
  if (original === null) {
    throw new TransaccionNoEncontrada();
  }
  if (original.clase === 'reversa') {
    throw new NoSeRevierteUnaReversa();
  }
  if (original.revertida) {
    throw new TransaccionYaRevertida();
  }
  if (original.conDevoluciones) {
    throw new TransaccionConDevoluciones();
  }
  const periodo = await repos.periodos.buscar(usuarioId, original.periodoId);
  if (periodo === null || periodo.cerrado) {
    throw new SoloSeCorrigeElPeriodoAbierto();
  }
  return original;
}

export async function corregirTransaccion(
  repos: Repositorios,
  pedido: PedidoDeCorreccion,
  registrar: RegistrarCorreccion,
): Promise<Registro> {
  const clase = CLASE_DEL_TIPO[pedido.tipo];
  if (pedido.claveIdempotencia !== null) {
    const previa = await repos.operaciones.buscarPorClave(pedido.usuarioId, pedido.claveIdempotencia);
    if (previa !== null) {
      if (previa.clase !== clase) {
        throw new ClaveDeIdempotenciaReusada();
      }
      return { transaccionId: previa.transaccionId, periodoId: previa.periodoId, capturaTardia: previa.capturaTardia };
    }
  }
  const original = await exigirCorregible(repos, pedido.usuarioId, pedido.transaccionId);
  if (!mismaFamilia(original.clase, clase)) {
    throw new CorreccionDeOtroTipo();
  }
  return registrar({
    transaccionId: pedido.transaccionId,
    descripcion: `Reversa: ${original.descripcion}`,
    movimientos: construirReversa(original.movimientos),
    movimientosPresupuesto: revertirPresupuesto(original.movimientosPresupuesto),
  });
}
