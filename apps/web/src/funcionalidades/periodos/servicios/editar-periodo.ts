import type { PeriodoLeido } from '../esquemas/periodos';

export type CambiosDelPeriodo = { readonly nombre: string; readonly termina: string };

export type PedidoDeEdicion = { readonly tipo: 'listo'; readonly cuerpo: Readonly<Record<string, string>> } | { readonly tipo: 'error'; readonly campo: 'nombre' | 'termina' | null; readonly mensaje: string };

export const MENSAJES_DE_EDICION: Readonly<Record<string, string>> = {
  PERIODO_YA_CERRADO: 'Este periodo ya está cerrado: solo puedes cambiarle el nombre.',
  PERIODO_NO_CONTIGUO: 'El periodo tiene que empezar justo después del anterior.',
  MOVIMIENTOS_FUERA_DEL_PERIODO: 'Con esas fechas quedarían fuera movimientos que ya registraste. Elige una fecha de fin más tarde.',
  RANGO_DE_PERIODO_INVALIDO: 'La fecha de fin no puede ser antes del inicio.',
  FECHA_INVALIDA: 'Esa fecha no existe. Revísala.',
};

export function rutaDeEditarPeriodo(periodoId: string): string {
  return `/periodo/${encodeURIComponent(periodoId)}/editar`;
}

export function pedidoDeEdicion(periodo: PeriodoLeido, cambios: CambiosDelPeriodo): PedidoDeEdicion {
  const nombre = cambios.nombre.trim();
  if (nombre === '') {
    return { tipo: 'error', campo: 'nombre', mensaje: 'Escribe un nombre para el periodo.' };
  }
  const cerrado = periodo.estado === 'cerrado';
  if (!cerrado && cambios.termina < periodo.inicia) {
    return { tipo: 'error', campo: 'termina', mensaje: MENSAJES_DE_EDICION.RANGO_DE_PERIODO_INVALIDO ?? '' };
  }
  const cuerpo = {
    ...(nombre === periodo.nombre ? {} : { nombre }),
    ...(cerrado || cambios.termina === periodo.termina || cambios.termina === '' ? {} : { termina: cambios.termina }),
  };
  return Object.keys(cuerpo).length === 0 ? { tipo: 'error', campo: null, mensaje: 'No cambiaste nada.' } : { tipo: 'listo', cuerpo };
}
