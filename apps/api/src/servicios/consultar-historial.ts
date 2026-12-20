import {
  type DetalleDeTransaccion,
  detalleDeTransaccion,
  type FilaDelHistorial,
  filaDelHistorial,
  type GrupoDeSobresDelHistorial,
  alcanceDelHistorial,
  textoParaBuscar,
  type TipoDelHistorial,
  TransaccionNoEncontrada,
  MovimientoEntreSobresNoEncontrado,
} from '@presupuestos/dominio';
import type { CursorDelHistorial, Repositorios } from '../repositorios/index.js';

export const MOVIMIENTOS_POR_PAGINA = 30;
export const MAXIMO_POR_PAGINA = 100;

export interface ConsultaDelHistorial {
  readonly tipo: TipoDelHistorial | null;
  readonly buscar: string | null;
  readonly periodoId: string | null;
  readonly cuentaId: string | null;
  readonly sobreId: string | null;
  readonly despuesDe: CursorDelHistorial | null;
  readonly limite: number;
}

export interface PaginaDelHistorial {
  readonly movimientos: readonly FilaDelHistorial[];
  readonly siguiente: CursorDelHistorial | null;
}

export async function consultarHistorial(
  repos: Repositorios,
  usuarioId: string,
  consulta: ConsultaDelHistorial,
): Promise<PaginaDelHistorial> {
  const alcance = alcanceDelHistorial(consulta.tipo, { cuentaId: consulta.cuentaId });
  const entradas = await repos.historial.pagina(
    usuarioId,
    {
      ...alcance,
      periodoId: consulta.periodoId,
      cuentaId: consulta.cuentaId,
      sobreId: consulta.sobreId,
      buscar: consulta.buscar === null ? null : textoParaBuscar(consulta.buscar),
      antesDe: consulta.despuesDe,
    },
    consulta.limite + 1,
  );
  const pagina = entradas.slice(0, consulta.limite);
  const ultima = pagina.at(-1);
  return {
    movimientos: pagina.map((entrada) =>
      filaDelHistorial(entrada, { cuentaId: consulta.cuentaId, sobreId: consulta.sobreId }),
    ),
    siguiente:
      entradas.length > consulta.limite && ultima !== undefined
        ? { fecha: ultima.fecha, creada: ultima.creada, id: ultima.id }
        : null,
  };
}

export async function consultarTransaccion(
  repos: Repositorios,
  usuarioId: string,
  transaccionId: string,
): Promise<DetalleDeTransaccion> {
  const transaccion = await repos.historial.transaccion(usuarioId, transaccionId);
  if (transaccion === null) {
    throw new TransaccionNoEncontrada();
  }
  return detalleDeTransaccion(transaccion);
}

export async function consultarGrupoDeSobres(
  repos: Repositorios,
  usuarioId: string,
  grupoId: string,
): Promise<GrupoDeSobresDelHistorial> {
  const grupo = await repos.historial.grupoDeSobres(usuarioId, grupoId);
  if (grupo === null) {
    throw new MovimientoEntreSobresNoEncontrado();
  }
  return grupo;
}
