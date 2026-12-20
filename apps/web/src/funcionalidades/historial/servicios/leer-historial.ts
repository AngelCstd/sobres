import type { EnviarALaApi } from '@/compartido/api/contrato';
import { esquemaDelPeriodoActual } from '@/funcionalidades/sobres/esquemas/sobres';
import { esquemaDeGrupoDeSobres, esquemaDePagina, esquemaDeTransaccion, type FilaLeida, type GrupoDeSobresLeido, type TransaccionLeida } from '../esquemas/historial';
import { type Filtro, rutaDeMovimientos } from './pantalla-del-historial';

export type PaginaDelHistorial = {
  readonly filas: readonly FilaLeida[];
  readonly siguiente: string | null;
};

export type Lectura<T> = { readonly tipo: 'listo'; readonly datos: T } | { readonly tipo: 'no_existe' } | { readonly tipo: 'error' };

export async function leerPaginaDelHistorial(enviar: EnviarALaApi, filtro: Filtro, cursor: string | null): Promise<Lectura<PaginaDelHistorial>> {
  const respuesta = await enviar({
    metodo: 'GET',
    ruta: rutaDeMovimientos(filtro, cursor),
  });
  if (!respuesta.ok) {
    return { tipo: 'error' };
  }
  const pagina = esquemaDePagina.safeParse(respuesta.datos);
  return pagina.success
    ? {
        tipo: 'listo',
        datos: {
          filas: pagina.data.movimientos,
          siguiente: pagina.data.siguiente,
        },
      }
    : { tipo: 'error' };
}

export async function leerPeriodoAbierto(enviar: EnviarALaApi): Promise<Lectura<{ readonly id: string; readonly hoy: string } | null>> {
  const respuesta = await enviar({ metodo: 'GET', ruta: '/resumen' });
  if (!respuesta.ok) {
    return respuesta.codigo === 'SIN_PERIODO_ABIERTO' ? { tipo: 'listo', datos: null } : { tipo: 'error' };
  }
  const leido = esquemaDelPeriodoActual.safeParse(respuesta.datos);
  return leido.success
    ? {
        tipo: 'listo',
        datos: { id: leido.data.periodo.id, hoy: leido.data.periodo.hoy },
      }
    : { tipo: 'error' };
}

export async function leerMovimiento(
  enviar: EnviarALaApi,
  transaccionId: string,
): Promise<
  Lectura<{
    readonly transaccion: TransaccionLeida;
    readonly periodoAbiertoId: string | null;
  }>
> {
  const [respuesta, periodo] = await Promise.all([
    enviar({
      metodo: 'GET',
      ruta: `/transacciones/${encodeURIComponent(transaccionId)}`,
    }),
    leerPeriodoAbierto(enviar),
  ]);
  if (!respuesta.ok) {
    return respuesta.codigo === 'TRANSACCION_NO_ENCONTRADA' ? { tipo: 'no_existe' } : { tipo: 'error' };
  }
  const transaccion = esquemaDeTransaccion.safeParse(respuesta.datos);
  if (!transaccion.success || periodo.tipo !== 'listo') {
    return { tipo: 'error' };
  }
  return {
    tipo: 'listo',
    datos: {
      transaccion: transaccion.data,
      periodoAbiertoId: periodo.datos?.id ?? null,
    },
  };
}

export async function leerGrupoDeSobres(
  enviar: EnviarALaApi,
  grupoId: string,
): Promise<
  Lectura<{
    readonly grupo: GrupoDeSobresLeido;
    readonly periodoAbiertoId: string | null;
  }>
> {
  const [respuesta, periodo] = await Promise.all([
    enviar({
      metodo: 'GET',
      ruta: `/movimientos-entre-sobres/${encodeURIComponent(grupoId)}`,
    }),
    leerPeriodoAbierto(enviar),
  ]);
  if (!respuesta.ok) {
    return respuesta.codigo === 'MOVIMIENTO_ENTRE_SOBRES_NO_ENCONTRADO' ? { tipo: 'no_existe' } : { tipo: 'error' };
  }
  const grupo = esquemaDeGrupoDeSobres.safeParse(respuesta.datos);
  return grupo.success && periodo.tipo === 'listo'
    ? {
        tipo: 'listo',
        datos: {
          grupo: grupo.data,
          periodoAbiertoId: periodo.datos?.id ?? null,
        },
      }
    : { tipo: 'error' };
}
