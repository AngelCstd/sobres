import {
  type Centavos,
  centavos,
  calcularEstadoDeSobre,
  type EstadoSobreDeAhorro,
  type EstadoSobreDeGasto,
  PeriodoNoEncontrado,
} from '@presupuestos/dominio';
import type { MovimientoDeSobreGuardado, OpcionesDeLista, Repositorios, SobreDetallado } from '../repositorios/index.js';

export interface EstadoDeSaldo {
  readonly tipo: 'por_repartir' | 'pago_tarjeta';
  readonly saldo: Centavos;
}

export interface SobreConEstado {
  readonly sobre: SobreDetallado;
  readonly estado: EstadoSobreDeGasto | EstadoSobreDeAhorro | EstadoDeSaldo;
}

function estadoDe(
  sobre: SobreDetallado,
  movimientos: readonly MovimientoDeSobreGuardado[],
  periodoId: string,
): SobreConEstado['estado'] {
  if (sobre.tipo === 'por_repartir' || sobre.tipo === 'pago_tarjeta') {
    return { tipo: sobre.tipo, saldo: centavos(movimientos.reduce<bigint>((suma, movimiento) => suma + movimiento.monto, 0n)) };
  }
  return calcularEstadoDeSobre({ sobre: { tipo: sobre.tipo, montoObjetivo: sobre.montoObjetivo }, movimientos, periodoId });
}

export async function consultarSobres(
  repos: Repositorios,
  usuarioId: string,
  periodoId: string,
  opciones: OpcionesDeLista = {},
): Promise<SobreConEstado[]> {
  if ((await repos.periodos.buscar(usuarioId, periodoId)) === null) {
    throw new PeriodoNoEncontrado();
  }
  const [sobres, movimientos] = await Promise.all([
    repos.sobres.listar(usuarioId, opciones),
    repos.presupuesto.movimientosHasta(usuarioId, periodoId),
  ]);
  return sobres.map((sobre) => ({
    sobre,
    estado: estadoDe(
      sobre,
      movimientos.filter((movimiento) => movimiento.sobreId === sobre.id),
      periodoId,
    ),
  }));
}
