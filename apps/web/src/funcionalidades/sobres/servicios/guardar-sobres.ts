import { type Centavos, formatearMonto } from '@presupuestos/dominio/dinero';
import type { EnviarALaApi } from '@/compartido/api/contrato';
import type { ResultadoDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import { mensajeDelError } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { esquemaDeSobreCreado } from '../esquemas/sobre-nuevo';

export type SobreNuevo = { readonly tipo: 'gasto' | 'ahorro'; readonly nombre: string; readonly metaCentavos: Centavos; readonly icono: string | null; readonly descripcion?: string | null | undefined };

export type CambiosDeSobre = { readonly nombre: string; readonly metaCentavos: Centavos; readonly icono: string | null; readonly descripcion?: string | null | undefined };

export type ResultadoDeCrearSobre = { readonly tipo: 'listo'; readonly id: string } | { readonly tipo: 'error'; readonly mensaje: string };

export type ResultadoDeGuardarSobre = { readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string };

const MENSAJES: Readonly<Record<string, string>> = {
  NOMBRE_REPETIDO: 'Ya tienes un sobre con ese nombre.',
  SOBRE_DE_SISTEMA: 'Ese sobre lo maneja la app y no se puede cambiar.',
  SOBRE_NO_ENCONTRADO: 'Ese sobre ya no existe.',
};

function error(codigo: string | null, mensaje: string | null): { readonly tipo: 'error'; readonly mensaje: string } {
  return { tipo: 'error', mensaje: (codigo === null ? undefined : MENSAJES[codigo]) ?? mensajeDelError(codigo, mensaje) };
}

function ruta(sobreId: string): string {
  return `/sobres/${encodeURIComponent(sobreId)}`;
}

export async function crearSobre(enviar: EnviarALaApi, sobre: SobreNuevo): Promise<ResultadoDeCrearSobre> {
  const respuesta = await enviar({ metodo: 'POST', ruta: '/sobres', cuerpo: { nombre: sobre.nombre, tipo: sobre.tipo, metaCentavos: String(sobre.metaCentavos), icono: sobre.icono, ...(sobre.descripcion === undefined || sobre.descripcion === null ? {} : { descripcion: sobre.descripcion }) } });
  if (!respuesta.ok) {
    return error(respuesta.codigo, respuesta.mensaje);
  }
  const creado = esquemaDeSobreCreado.safeParse(respuesta.datos);
  return creado.success ? { tipo: 'listo', id: creado.data.id } : error(null, null);
}

export async function guardarSobre(enviar: EnviarALaApi, sobreId: string, cambios: CambiosDeSobre): Promise<ResultadoDeGuardarSobre> {
  const respuesta = await enviar({ metodo: 'PATCH', ruta: ruta(sobreId), cuerpo: { nombre: cambios.nombre, metaCentavos: String(cambios.metaCentavos), icono: cambios.icono, ...(cambios.descripcion === undefined ? {} : { descripcion: cambios.descripcion }) } });
  return respuesta.ok ? { tipo: 'listo' } : error(respuesta.codigo, respuesta.mensaje);
}

export async function eliminarSobre(enviar: EnviarALaApi, sobreId: string): Promise<ResultadoDeBaja> {
  const respuesta = await enviar({ metodo: 'DELETE', ruta: ruta(sobreId) });
  if (respuesta.ok) {
    return { tipo: 'listo' };
  }
  return respuesta.codigo === 'TIENE_MOVIMIENTOS' ? { tipo: 'tiene_movimientos' } : error(respuesta.codigo, respuesta.mensaje);
}

export async function archivarSobre(enviar: EnviarALaApi, sobreId: string): Promise<ResultadoDeBaja> {
  const respuesta = await enviar({ metodo: 'PATCH', ruta: ruta(sobreId), cuerpo: { archivado: true } });
  return respuesta.ok ? { tipo: 'listo' } : error(respuesta.codigo, respuesta.mensaje);
}

export function textoDeLaBajaDelSobre(hoja: 'eliminar' | 'archivar' | 'tiene_movimientos', nombre: string) {
  switch (hoja) {
    case 'eliminar':
      return { titulo: `¿Eliminar ${nombre}?`, texto: 'Se borra para siempre. Solo se puede si nunca tuvo movimientos.', confirmar: 'Sí, eliminar' };
    case 'archivar':
      return { titulo: `¿Archivar ${nombre}?`, texto: 'Deja de aparecer en tus sobres. Su historial se queda guardado.', confirmar: 'Sí, archivar' };
    case 'tiene_movimientos':
      return {
        titulo: `${nombre} tiene movimientos`,
        texto: 'No se puede eliminar porque ya tiene movimientos. Puedes archivarlo: deja de aparecer en tus sobres y su historial se queda.',
        confirmar: 'Archivar en su lugar',
      };
  }
}

export function montoParaEditar(monto: Centavos): string {
  return formatearMonto(monto).replace('$', '');
}
