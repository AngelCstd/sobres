import { formatearMonto } from '@presupuestos/dominio/dinero';
import type { EnviarALaApi } from '@/compartido/api/contrato';
import type { ResultadoDeBaja, TextoDeLaBaja, HojaDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import type { Tono } from '@/compartido/ui/tonos';
import { esquemaDelPeriodoActual } from '@/funcionalidades/sobres/esquemas/sobres';
import { mensajeDelError } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { type CategoriaEnviada, type CategoriaLeida, esquemaDeCategoriaCreada, esquemaDeCategorias } from '../esquemas/categorias';

export const NOMBRE_DE_AJUSTE = 'Ajuste';

export type Lectura<T> = { readonly tipo: 'listo'; readonly datos: T } | { readonly tipo: 'sin_periodo' } | { readonly tipo: 'no_existe' } | { readonly tipo: 'error' };

export type FilaDeCategoria = {
  readonly id: string;
  readonly nombre: string;
  readonly icono: string;
  readonly tono: Tono | null;
  readonly gastado: string;
  readonly editable: boolean;
};

export type ResultadoDeCategoria = { readonly tipo: 'listo'; readonly id: string } | { readonly tipo: 'error'; readonly mensaje: string };

const MENSAJES: Readonly<Record<string, string>> = {
  NOMBRE_REPETIDO: 'Ya tienes una categoría con ese nombre.',
  CUENTA_DE_SISTEMA: 'Esa categoría la maneja la app y no se puede cambiar.',
  CUENTA_NO_ENCONTRADA: 'Esa categoría ya no existe.',
};

function error(codigo: string | null, mensaje: string | null): { readonly tipo: 'error'; readonly mensaje: string } {
  return { tipo: 'error', mensaje: (codigo === null ? undefined : MENSAJES[codigo]) ?? mensajeDelError(codigo, mensaje) };
}

function esAjuste(categoria: CategoriaLeida): boolean {
  return !categoria.sinCategoria && categoria.nombre === NOMBRE_DE_AJUSTE && categoria.color === null && categoria.icono === null;
}

export function filasDeCategorias(categorias: readonly CategoriaLeida[]): readonly FilaDeCategoria[] {
  return categorias
    .filter((categoria) => !categoria.archivada && !esAjuste(categoria))
    .map((categoria) => ({
      id: categoria.id,
      nombre: categoria.nombre,
      icono: categoria.icono ?? '🏷️',
      tono: categoria.color,
      gastado: categoria.gastado > 0n ? `${formatearMonto(categoria.gastado)} este periodo` : 'Nada este periodo',
      editable: !categoria.sinCategoria,
    }));
}

export async function leerCategorias(enviar: EnviarALaApi): Promise<Lectura<readonly CategoriaLeida[]>> {
  const resumen = await enviar({ metodo: 'GET', ruta: '/resumen' });
  if (!resumen.ok) {
    return resumen.codigo === 'SIN_PERIODO_ABIERTO' ? { tipo: 'sin_periodo' } : { tipo: 'error' };
  }
  const periodo = esquemaDelPeriodoActual.safeParse(resumen.datos);
  if (!periodo.success) {
    return { tipo: 'error' };
  }
  const respuesta = await enviar({ metodo: 'GET', ruta: `/categorias?periodoId=${encodeURIComponent(periodo.data.periodo.id)}` });
  if (!respuesta.ok) {
    return { tipo: 'error' };
  }
  const categorias = esquemaDeCategorias.safeParse(respuesta.datos);
  return categorias.success ? { tipo: 'listo', datos: categorias.data } : { tipo: 'error' };
}

export async function leerCategoria(enviar: EnviarALaApi, categoriaId: string): Promise<Lectura<CategoriaLeida>> {
  const lectura = await leerCategorias(enviar);
  if (lectura.tipo !== 'listo') {
    return lectura;
  }
  const categoria = lectura.datos.find((fila) => fila.id === categoriaId && !fila.sinCategoria && !esAjuste(fila));
  return categoria === undefined ? { tipo: 'no_existe' } : { tipo: 'listo', datos: categoria };
}

function ruta(categoriaId: string): string {
  return `/categorias/${encodeURIComponent(categoriaId)}`;
}

export async function crearCategoria(enviar: EnviarALaApi, categoria: CategoriaEnviada): Promise<ResultadoDeCategoria> {
  const respuesta = await enviar({ metodo: 'POST', ruta: '/categorias', cuerpo: categoria });
  if (!respuesta.ok) {
    return error(respuesta.codigo, respuesta.mensaje);
  }
  const creada = esquemaDeCategoriaCreada.safeParse(respuesta.datos);
  return creada.success ? { tipo: 'listo', id: creada.data.id } : error(null, null);
}

export async function guardarCategoria(enviar: EnviarALaApi, categoriaId: string, categoria: CategoriaEnviada): Promise<ResultadoDeCategoria> {
  const respuesta = await enviar({ metodo: 'PATCH', ruta: ruta(categoriaId), cuerpo: categoria });
  return respuesta.ok ? { tipo: 'listo', id: categoriaId } : error(respuesta.codigo, respuesta.mensaje);
}

export async function eliminarCategoria(enviar: EnviarALaApi, categoriaId: string): Promise<ResultadoDeBaja> {
  const respuesta = await enviar({ metodo: 'DELETE', ruta: ruta(categoriaId) });
  if (respuesta.ok) {
    return { tipo: 'listo' };
  }
  return respuesta.codigo === 'TIENE_MOVIMIENTOS' ? { tipo: 'tiene_movimientos' } : error(respuesta.codigo, respuesta.mensaje);
}

export async function archivarCategoria(enviar: EnviarALaApi, categoriaId: string): Promise<ResultadoDeBaja> {
  const respuesta = await enviar({ metodo: 'PATCH', ruta: ruta(categoriaId), cuerpo: { archivado: true } });
  return respuesta.ok ? { tipo: 'listo' } : error(respuesta.codigo, respuesta.mensaje);
}

export function textoDeLaBajaDeCategoria(hoja: HojaDeBaja, nombre: string): TextoDeLaBaja {
  switch (hoja) {
    case 'eliminar':
      return { titulo: `¿Eliminar ${nombre}?`, texto: 'Se borra para siempre. Solo se puede si nunca la usaste en un gasto.', confirmar: 'Sí, eliminar' };
    case 'archivar':
      return { titulo: `¿Archivar ${nombre}?`, texto: 'Ya no la verás al registrar gastos. Tus gastos anteriores la conservan.', confirmar: 'Sí, archivar' };
    case 'tiene_movimientos':
      return {
        titulo: `${nombre} tiene gastos`,
        texto: 'No se puede eliminar porque ya la usaste en gastos. Puedes archivarla: ya no la verás al registrar y tus gastos la conservan.',
        confirmar: 'Archivar en su lugar',
      };
  }
}
