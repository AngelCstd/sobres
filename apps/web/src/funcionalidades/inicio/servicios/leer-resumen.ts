import type { RespuestaDeApi } from '@/compartido/api/contrato';
import { esquemaDelResumen } from '../esquemas/resumen';
import { type PantallaDelInicio, pantallaDelInicio } from './pantalla-del-inicio';

export type ResultadoDelInicio =
  | { readonly tipo: 'listo'; readonly pantalla: PantallaDelInicio }
  | { readonly tipo: 'sin_periodo' }
  | { readonly tipo: 'error' };

export function leerResumen(respuesta: RespuestaDeApi): ResultadoDelInicio {
  if (!respuesta.ok) {
    return respuesta.codigo === 'SIN_PERIODO_ABIERTO' ? { tipo: 'sin_periodo' } : { tipo: 'error' };
  }
  const leido = esquemaDelResumen.safeParse(respuesta.datos);
  return leido.success ? { tipo: 'listo', pantalla: pantallaDelInicio(leido.data) } : { tipo: 'error' };
}
