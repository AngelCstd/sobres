import type { RespuestaDeApi } from '@/compartido/api/contrato';
import { esquemaDeRegistro } from '../esquemas/catalogo';

export type ResultadoDelRegistro =
  | { readonly tipo: 'listo'; readonly transaccionId: string }
  | { readonly tipo: 'periodo_terminado' }
  | { readonly tipo: 'error'; readonly mensaje: string };

const CODIGOS_DE_PERIODO_TERMINADO = new Set(['PERIODO_VENCIDO', 'PERIODO_CERRADO', 'SIN_PERIODO_PARA_LA_FECHA', 'SIN_PERIODO_ABIERTO']);

const MENSAJES: Readonly<Record<string, string>> = {
  SIN_CONEXION: 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.',
  NO_AUTENTICADO: 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.',
  PARTES_NO_SUMAN_EL_TOTAL: 'Las partes no suman el total. Revísalas.',
  MISMA_CUENTA: 'Elige dos cuentas distintas.',
  TRANSFERENCIA_NO_PERMITIDA: 'No se puede pasar dinero entre esas cuentas.',
  SOBRE_NO_ADMITE_GASTOS: 'Ese sobre no admite gastos. Elige otro.',
  SOBRE_NO_PUEDE_DAR_DINERO: 'Ese sobre no puede dar dinero. Elige otro.',
  TARJETA_SIN_SOBRE_DE_PAGO: 'Esa tarjeta no tiene su sobre de pago. Revisa la cuenta.',
  NOMBRE_REPETIDO: 'Ya tienes una cuenta con ese nombre.',
  TRANSACCION_YA_REVERTIDA: 'Este movimiento ya se había deshecho.',
  TRANSACCION_CON_DEVOLUCIONES: 'Este gasto tiene devoluciones y no se puede deshacer.',
  SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO: 'Solo puedes cambiar movimientos del periodo abierto.',
  CORRECCION_DE_OTRO_TIPO: 'Este movimiento no se puede cambiar a otro tipo.',
  NO_SE_REVIERTE_UNA_REVERSA: 'Este movimiento ya es un deshacer y no se puede deshacer.',
  SIN_DIFERENCIA: 'El saldo ya cuadra: no hay nada que ajustar.',
  CUENTA_NO_SE_AJUSTA: 'Esta cuenta no se puede ajustar.',
  CUENTA_NO_ES_DE_INVERSION: 'Esta cuenta no es de inversión.',
  DATOS_INVALIDOS: 'Algo de lo que escribiste no se pudo leer. Revísalo.',
};

export function mensajeDelError(codigo: string | null, mensaje: string | null): string {
  return (codigo === null ? undefined : MENSAJES[codigo]) ?? mensaje ?? 'Algo falló del otro lado. Inténtalo otra vez.';
}

export function resultadoDelRegistro(respuesta: RespuestaDeApi): ResultadoDelRegistro {
  if (!respuesta.ok) {
    if (respuesta.codigo !== null && CODIGOS_DE_PERIODO_TERMINADO.has(respuesta.codigo)) {
      return { tipo: 'periodo_terminado' };
    }
    return { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje) };
  }
  const leido = esquemaDeRegistro.safeParse(respuesta.datos);
  return leido.success ? { tipo: 'listo', transaccionId: leido.data.transaccionId } : { tipo: 'error', mensaje: mensajeDelError(null, null) };
}
