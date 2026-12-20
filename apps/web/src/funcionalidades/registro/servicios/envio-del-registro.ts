import type { ResultadoDelRegistro } from './resultado-del-registro';

export type EstadoDelEnvio =
  | { readonly fase: 'editando'; readonly clave: string; readonly error: string | null }
  | { readonly fase: 'guardando'; readonly clave: string }
  | { readonly fase: 'listo'; readonly transaccionId: string }
  | { readonly fase: 'periodo_terminado' };

export type AccionDelEnvio =
  | { readonly tipo: 'enviar' }
  | { readonly tipo: 'recibir'; readonly resultado: ResultadoDelRegistro }
  | { readonly tipo: 'cerrarError' };

export function envioNuevo(clave: string): EstadoDelEnvio {
  return { fase: 'editando', clave, error: null };
}

export function avanzarEnvio(estado: EstadoDelEnvio, accion: AccionDelEnvio): EstadoDelEnvio {
  switch (accion.tipo) {
    case 'enviar':
      return estado.fase === 'editando' ? { fase: 'guardando', clave: estado.clave } : estado;
    case 'recibir':
      if (estado.fase !== 'guardando') {
        return estado;
      }
      if (accion.resultado.tipo === 'listo') {
        return { fase: 'listo', transaccionId: accion.resultado.transaccionId };
      }
      if (accion.resultado.tipo === 'periodo_terminado') {
        return { fase: 'periodo_terminado' };
      }
      return { fase: 'editando', clave: estado.clave, error: accion.resultado.mensaje };
    case 'cerrarError':
      return estado.fase === 'editando' ? { ...estado, error: null } : estado;
  }
}
