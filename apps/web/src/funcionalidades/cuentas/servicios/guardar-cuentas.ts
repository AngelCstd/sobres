import type { Centavos } from '@presupuestos/dominio/dinero';
import type { EnviarALaApi } from '@/compartido/api/contrato';
import { mensajeDelError } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { esquemaDeCuentaCreada, type TipoDeCuentaPropia } from '../esquemas/cuentas';

export type CuentaNueva = {
  readonly tipo: TipoDeCuentaPropia;
  readonly nombre: string;
  readonly icono: string | null;
  readonly oculta?: boolean;
  readonly diaDeCorte: number | null;
  readonly diaLimite: number | null;
  readonly saldoInicial: Centavos;
};

export type CambiosDeCuenta = {
  readonly nombre: string;
  readonly icono: string | null;
  readonly dias: { readonly diaDeCorte: number; readonly diaLimite: number } | null;
  readonly oculta?: boolean | null;
};

export type ResultadoDeCrear =
  | { readonly tipo: 'listo'; readonly id: string; readonly avisoDelSaldo: string | null }
  | { readonly tipo: 'error'; readonly mensaje: string };

export type ResultadoDeGuardar = { readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string };

export type ResultadoDeEliminar = { readonly tipo: 'listo' } | { readonly tipo: 'tiene_movimientos' } | { readonly tipo: 'error'; readonly mensaje: string };

const MENSAJES: Readonly<Record<string, string>> = {
  NOMBRE_REPETIDO: 'Ya tienes una cuenta con ese nombre.',
  CUENTA_DE_SISTEMA: 'Esa cuenta la maneja la app y no se puede cambiar.',
  CUENTA_NO_ENCONTRADA: 'Esa cuenta ya no existe.',
  CUENTA_NO_SE_OCULTA: 'Solo puedes ocultar cuentas de dinero: efectivo, tarjeta o inversión.',
};

function error(codigo: string | null, mensaje: string | null): { readonly tipo: 'error'; readonly mensaje: string } {
  return { tipo: 'error', mensaje: (codigo === null ? undefined : MENSAJES[codigo]) ?? mensajeDelError(codigo, mensaje) };
}

export async function crearCuenta(enviar: EnviarALaApi, cuenta: CuentaNueva, clave: string): Promise<ResultadoDeCrear> {
  const respuesta = await enviar({
    metodo: 'POST',
    ruta: '/cuentas',
    cuerpo: { nombre: cuenta.nombre, tipo: cuenta.tipo, icono: cuenta.icono, diaDeCorte: cuenta.diaDeCorte, diaLimite: cuenta.diaLimite, ...(cuenta.oculta === true ? { oculta: true } : {}) },
  });
  if (!respuesta.ok) {
    return error(respuesta.codigo, respuesta.mensaje);
  }
  const creada = esquemaDeCuentaCreada.safeParse(respuesta.datos);
  if (!creada.success) {
    return error(null, null);
  }
  if (cuenta.saldoInicial === 0n) {
    return { tipo: 'listo', id: creada.data.id, avisoDelSaldo: null };
  }
  const saldo = await enviar({
    metodo: 'POST',
    ruta: '/saldo-inicial',
    clave: `${clave}-saldo`,
    cuerpo: { fecha: null, saldos: [{ cuentaId: creada.data.id, montoCentavos: String(cuenta.saldoInicial) }] },
  });
  return {
    tipo: 'listo',
    id: creada.data.id,
    avisoDelSaldo: saldo.ok ? null : `Creamos ${cuenta.nombre}, pero no pudimos guardar su saldo. ${error(saldo.codigo, saldo.mensaje).mensaje}`,
  };
}

export async function guardarCambios(enviar: EnviarALaApi, cuentaId: string, cambios: CambiosDeCuenta): Promise<ResultadoDeGuardar> {
  const ruta = `/cuentas/${encodeURIComponent(cuentaId)}`;
  const respuesta = await enviar({ metodo: 'PATCH', ruta, cuerpo: { nombre: cambios.nombre, icono: cambios.icono, ...(cambios.oculta === null || cambios.oculta === undefined ? {} : { oculta: cambios.oculta }) } });
  if (!respuesta.ok) {
    return error(respuesta.codigo, respuesta.mensaje);
  }
  if (cambios.dias === null) {
    return { tipo: 'listo' };
  }
  const dias = await enviar({ metodo: 'PUT', ruta: `/tarjetas/${encodeURIComponent(cuentaId)}/dias`, cuerpo: cambios.dias });
  return dias.ok ? { tipo: 'listo' } : error(dias.codigo, dias.mensaje);
}

export async function eliminarCuenta(enviar: EnviarALaApi, cuentaId: string): Promise<ResultadoDeEliminar> {
  const respuesta = await enviar({ metodo: 'DELETE', ruta: `/cuentas/${encodeURIComponent(cuentaId)}` });
  if (respuesta.ok) {
    return { tipo: 'listo' };
  }
  return respuesta.codigo === 'TIENE_MOVIMIENTOS' ? { tipo: 'tiene_movimientos' } : error(respuesta.codigo, respuesta.mensaje);
}

export async function archivarCuenta(enviar: EnviarALaApi, cuentaId: string): Promise<ResultadoDeGuardar> {
  const respuesta = await enviar({ metodo: 'PATCH', ruta: `/cuentas/${encodeURIComponent(cuentaId)}`, cuerpo: { archivado: true } });
  return respuesta.ok ? { tipo: 'listo' } : error(respuesta.codigo, respuesta.mensaje);
}

export async function reactivarCuenta(enviar: EnviarALaApi, cuentaId: string): Promise<ResultadoDeGuardar> {
  const respuesta = await enviar({ metodo: 'PATCH', ruta: `/cuentas/${encodeURIComponent(cuentaId)}`, cuerpo: { archivado: false } });
  return respuesta.ok ? { tipo: 'listo' } : error(respuesta.codigo, respuesta.mensaje);
}
