import {
  type Aviso,
  avisosDelInicio,
  type Centavos,
  centavos,
  type DineroQueTienes,
  dineroQueTienes,
  type EstadoDelPeriodo,
  type GastoDelPeriodo,
  gastoDelPeriodo,
  type MovimientoReciente,
  movimientoReciente,
  negar,
  PeriodoNoEncontrado,
  SinPeriodoAbierto,
  type SobreParaAviso,
  situacionDelPeriodo,
  type TarjetaParaAviso,
  TIPOS_DE_CUENTA_QUE_CUENTAN_COMO_ENTRADA,
} from '@presupuestos/dominio';
import type { PeriodoConNombre, Repositorios } from '../repositorios/index.js';
import { consultarSobres, type SobreConEstado } from './consultar-sobres.js';
import { consultarTarjetas, type EstadoDeTarjeta } from './tarjetas.js';

export const CUANTOS_MOVIMIENTOS_RECIENTES = 4;

export interface PeriodoDelResumen {
  readonly id: string;
  readonly nombre: string;
  readonly inicia: string;
  readonly termina: string;
  readonly hoy: string;
  readonly diasQueQuedan: number;
  readonly estado: EstadoDelPeriodo;
}

export interface ResumenDelInicio {
  readonly periodo: PeriodoDelResumen;
  readonly dinero: DineroQueTienes;
  readonly porRepartir: Centavos;
  readonly avisos: Aviso[];
  readonly ultimosMovimientos: MovimientoReciente[];
}

export interface ResumenDelPeriodo extends GastoDelPeriodo {
  readonly periodo: PeriodoDelResumen;
  readonly entro: Centavos;
}

function periodoDelResumen(periodo: PeriodoConNombre, hoy: string): PeriodoDelResumen {
  return {
    id: periodo.id,
    nombre: periodo.nombre,
    inicia: periodo.inicia,
    termina: periodo.termina,
    hoy,
    ...situacionDelPeriodo(periodo, hoy),
  };
}

function sobresParaAviso(estados: readonly SobreConEstado[]): SobreParaAviso[] {
  return estados.flatMap(({ sobre, estado }) =>
    estado.tipo === 'gasto'
      ? [{ sobreId: sobre.id, nombre: sobre.nombre, tipo: 'gasto' as const, asignado: estado.asignado, disponible: estado.disponible }]
      : [],
  );
}

function saldoDelSobre(estados: readonly SobreConEstado[], cumple: (estado: SobreConEstado) => boolean): Centavos {
  const encontrado = estados.find(cumple);
  return encontrado !== undefined && 'saldo' in encontrado.estado ? encontrado.estado.saldo : centavos(0n);
}

function tarjetasParaAviso(tarjetas: readonly EstadoDeTarjeta[], estados: readonly SobreConEstado[]): TarjetaParaAviso[] {
  return tarjetas.flatMap((tarjeta) =>
    tarjeta.ciclo === null
      ? []
      : [
          {
            cuentaId: tarjeta.id,
            nombre: tarjeta.nombre,
            fechaLimite: tarjeta.ciclo.fechaLimite,
            diasQueQuedan: tarjeta.ciclo.diasParaLaFechaLimite,
            debes: tarjeta.ciclo.porPagarDelCorte,
            apartado: saldoDelSobre(estados, ({ sobre }) => sobre.tipo === 'pago_tarjeta' && sobre.cuentaTarjetaId === tarjeta.id),
          },
        ],
  );
}

export async function consultarResumen(repos: Repositorios, usuarioId: string): Promise<ResumenDelInicio> {
  const [periodos, hoy, cuentas, recientes] = await Promise.all([
    repos.periodos.listar(usuarioId),
    repos.perfiles.hoy(usuarioId),
    repos.cuentas.listar(usuarioId),
    repos.operaciones.recientes(usuarioId, CUANTOS_MOVIMIENTOS_RECIENTES),
  ]);
  const abierto = periodos.find((periodo) => !periodo.cerrado);
  if (abierto === undefined) {
    throw new SinPeriodoAbierto();
  }
  const [estados, tarjetas] = await Promise.all([
    consultarSobres(repos, usuarioId, abierto.id),
    consultarTarjetas(repos, usuarioId),
  ]);
  return {
    periodo: periodoDelResumen(abierto, hoy),
    dinero: dineroQueTienes(cuentas),
    porRepartir: saldoDelSobre(estados, ({ sobre }) => sobre.tipo === 'por_repartir'),
    avisos: avisosDelInicio({
      sobres: sobresParaAviso(estados),
      tarjetas: tarjetasParaAviso(tarjetas, estados),
      personas: cuentas
        .filter((cuenta) => cuenta.tipo === 'persona')
        .map((cuenta) => ({ cuentaId: cuenta.id, nombre: cuenta.nombre, saldo: cuenta.saldo })),
    }),
    ultimosMovimientos: recientes.map(movimientoReciente),
  };
}

export async function consultarResumenDelPeriodo(
  repos: Repositorios,
  usuarioId: string,
  periodoId: string,
): Promise<ResumenDelPeriodo> {
  const [periodos, hoy] = await Promise.all([repos.periodos.listar(usuarioId), repos.perfiles.hoy(usuarioId)]);
  const periodo = periodos.find((encontrado) => encontrado.id === periodoId);
  if (periodo === undefined) {
    throw new PeriodoNoEncontrado();
  }
  const [sobres, lineas, categorias, movidoEnIngresos] = await Promise.all([
    repos.sobres.listar(usuarioId, { incluirArchivados: true }),
    repos.presupuesto.movimientosHasta(usuarioId, periodoId),
    repos.cuentas.gastadoPorCategoria(usuarioId, periodoId),
    repos.cuentas.movidoEnPeriodo(usuarioId, periodoId, TIPOS_DE_CUENTA_QUE_CUENTAN_COMO_ENTRADA),
  ]);
  return {
    periodo: periodoDelResumen(periodo, hoy),
    entro: negar(movidoEnIngresos),
    ...gastoDelPeriodo({ periodoId, sobres, lineas, categorias }),
  };
}
