import type { EnviarALaApi } from '@/compartido/api/contrato';
import { esquemaDeSobres, type SobreLeido } from '@/funcionalidades/sobres/esquemas/sobres';
import { type AhorroDelPeriodo, esquemaDelAhorro, esquemaDelPeriodoActual, esquemaDelResumenDelPeriodo, esquemaDePeriodos, esquemaDeVistaPrevia, type PeriodoDeLaLista, type ResumenDelPeriodo } from '../esquemas/periodos';
import type { DatosDelCierre } from './cierre';

export type Lectura<T> = { readonly tipo: 'listo'; readonly datos: T } | { readonly tipo: 'sin_periodo' } | { readonly tipo: 'no_existe' } | { readonly tipo: 'error' };

async function periodoActualId(enviar: EnviarALaApi): Promise<Lectura<string>> {
  const respuesta = await enviar({ metodo: 'GET', ruta: '/resumen' });
  if (!respuesta.ok) {
    return respuesta.codigo === 'SIN_PERIODO_ABIERTO' ? { tipo: 'sin_periodo' } : { tipo: 'error' };
  }
  const leido = esquemaDelPeriodoActual.safeParse(respuesta.datos);
  return leido.success ? { tipo: 'listo', datos: leido.data.periodo.id } : { tipo: 'error' };
}

async function sobresDe(enviar: EnviarALaApi, periodoId: string): Promise<readonly SobreLeido[] | null> {
  const respuesta = await enviar({ metodo: 'GET', ruta: `/sobres?periodoId=${encodeURIComponent(periodoId)}` });
  const leidos = respuesta.ok ? esquemaDeSobres.safeParse(respuesta.datos) : null;
  return leidos?.success === true ? leidos.data : null;
}

export async function leerResumenDelPeriodo(
  enviar: EnviarALaApi,
  periodoId: string | null,
): Promise<Lectura<{ readonly resumen: ResumenDelPeriodo; readonly sobres: readonly SobreLeido[] }>> {
  const id = periodoId === null ? await periodoActualId(enviar) : ({ tipo: 'listo', datos: periodoId } as const);
  if (id.tipo !== 'listo') {
    return id;
  }
  const [respuesta, sobres] = await Promise.all([enviar({ metodo: 'GET', ruta: `/periodos/${encodeURIComponent(id.datos)}/resumen` }), sobresDe(enviar, id.datos)]);
  if (!respuesta.ok) {
    return respuesta.codigo === 'PERIODO_NO_ENCONTRADO' ? { tipo: 'no_existe' } : { tipo: 'error' };
  }
  const resumen = esquemaDelResumenDelPeriodo.safeParse(respuesta.datos);
  return resumen.success ? { tipo: 'listo', datos: { resumen: resumen.data, sobres: sobres ?? [] } } : { tipo: 'error' };
}

export async function leerDatosDelCierre(enviar: EnviarALaApi): Promise<Lectura<DatosDelCierre>> {
  const lectura = await leerResumenDelPeriodo(enviar, null);
  if (lectura.tipo !== 'listo') {
    return lectura;
  }
  const { resumen, sobres } = lectura.datos;
  const respuesta = await enviar({ metodo: 'GET', ruta: `/periodos/${encodeURIComponent(resumen.periodo.id)}/cierre/vista-previa` });
  if (!respuesta.ok) {
    return { tipo: 'error' };
  }
  const vista = esquemaDeVistaPrevia.safeParse(respuesta.datos);
  return vista.success ? { tipo: 'listo', datos: { periodo: resumen.periodo, resumen, vista: vista.data, sobres } } : { tipo: 'error' };
}

export type PeriodoAnterior = PeriodoDeLaLista & { readonly resumen: ResumenDelPeriodo | null };

export const PERIODOS_A_LEER = 12;

export type PeriodosLeidos = { readonly periodos: readonly PeriodoAnterior[]; readonly ahorro: readonly AhorroDelPeriodo[] };

async function leerAhorro(enviar: EnviarALaApi): Promise<readonly AhorroDelPeriodo[]> {
  const respuesta = await enviar({ metodo: 'GET', ruta: '/periodos/ahorro' });
  const leido = respuesta.ok ? esquemaDelAhorro.safeParse(respuesta.datos) : null;
  return leido?.success === true ? leido.data : [];
}

export async function leerPeriodosAnteriores(enviar: EnviarALaApi): Promise<Lectura<PeriodosLeidos>> {
  const [respuesta, ahorro] = await Promise.all([enviar({ metodo: 'GET', ruta: '/periodos' }), leerAhorro(enviar)]);
  if (!respuesta.ok) {
    return { tipo: 'error' };
  }
  const periodos = esquemaDePeriodos.safeParse(respuesta.datos);
  if (!periodos.success) {
    return { tipo: 'error' };
  }
  const cerrados = periodos.data
    .filter((periodo) => periodo.cerrado)
    .sort((a, b) => b.inicia.localeCompare(a.inicia))
    .slice(0, PERIODOS_A_LEER);
  const resumenes = await Promise.all(
    cerrados.map(async (periodo) => {
      const leido = await enviar({ metodo: 'GET', ruta: `/periodos/${encodeURIComponent(periodo.id)}/resumen` });
      const resumen = leido.ok ? esquemaDelResumenDelPeriodo.safeParse(leido.datos) : null;
      return { ...periodo, resumen: resumen?.success === true ? resumen.data : null };
    }),
  );
  return { tipo: 'listo', datos: { periodos: resumenes, ahorro } };
}
