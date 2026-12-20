import { type CodigoDeErrorDominio, ErrorDominio, FaltaDecisionDeNegativo } from '@presupuestos/dominio';
import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { NoAutenticado } from './autenticacion.js';

const NO_ENCONTRADO = 404;
const EN_CONFLICTO = 409;
const NO_PROCESABLE = 422;

const ESTADO_POR_CODIGO: Readonly<Record<CodigoDeErrorDominio, number>> = {
  MONTO_NO_POSITIVO: NO_PROCESABLE,
  MISMA_CUENTA: NO_PROCESABLE,
  SALDO_INICIAL_VACIO: NO_PROCESABLE,
  CUENTA_REPETIDA: NO_PROCESABLE,
  REVERSA_VACIA: NO_PROCESABLE,
  MISMO_SOBRE: NO_PROCESABLE,
  FALTA_DECISION_DE_NEGATIVO: NO_PROCESABLE,
  FECHA_INVALIDA: NO_PROCESABLE,
  RANGO_DE_PERIODO_INVALIDO: NO_PROCESABLE,
  CUENTA_NO_ENCONTRADA: NO_ENCONTRADO,
  SOBRE_NO_ENCONTRADO: NO_ENCONTRADO,
  CUENTA_NO_PUEDE_PAGAR: NO_PROCESABLE,
  SOBRE_NO_ADMITE_GASTOS: NO_PROCESABLE,
  SIN_PERIODO_PARA_LA_FECHA: NO_PROCESABLE,
  PERIODO_CERRADO: EN_CONFLICTO,
  TARJETA_SIN_SOBRE_DE_PAGO: NO_PROCESABLE,
  CUENTA_NO_ES_DE_INGRESO: NO_PROCESABLE,
  CUENTA_NO_ES_CATEGORIA_DE_GASTO: NO_PROCESABLE,
  CUENTA_NO_ES_EFECTIVO: NO_PROCESABLE,
  CUENTA_NO_ES_PERSONA: NO_PROCESABLE,
  TRANSFERENCIA_NO_PERMITIDA: NO_PROCESABLE,
  SOBRE_NO_PUEDE_DAR_DINERO: NO_PROCESABLE,
  PERIODO_NO_ENCONTRADO: NO_ENCONTRADO,
  SIN_PERIODO_ABIERTO: NO_ENCONTRADO,
  CUENTA_CON_SALDO: EN_CONFLICTO,
  SOBRE_CON_SALDO: EN_CONFLICTO,
  CUENTA_DE_SISTEMA: NO_PROCESABLE,
  SOBRE_DE_SISTEMA: NO_PROCESABLE,
  TIENE_MOVIMIENTOS: EN_CONFLICTO,
  PERIODO_VENCIDO: EN_CONFLICTO,
  PERIODO_YA_CERRADO: EN_CONFLICTO,
  HAY_UN_PERIODO_ANTERIOR_ABIERTO: EN_CONFLICTO,
  PERIODOS_SE_SOLAPAN: EN_CONFLICTO,
  HAY_UN_PERIODO_ABIERTO: EN_CONFLICTO,
  PERIODO_NO_CONTIGUO: EN_CONFLICTO,
  NOMBRE_DE_PAGO_DE_TARJETA_OCUPADO: EN_CONFLICTO,
  PAGO_SIN_PARTES: NO_PROCESABLE,
  PRESTAMO_SIN_SOBRE: NO_PROCESABLE,
  PARTES_NO_SUMAN_EL_TOTAL: NO_PROCESABLE,
  DIA_DE_TARJETA_INVALIDO: NO_PROCESABLE,
  CUENTA_NO_ES_TARJETA: NO_PROCESABLE,
  NOMBRE_REPETIDO: EN_CONFLICTO,
  CUENTA_NO_ADMITE_SALDO_INICIAL: NO_PROCESABLE,
  TRANSACCION_NO_ENCONTRADA: NO_ENCONTRADO,
  MOVIMIENTO_ENTRE_SOBRES_NO_ENCONTRADO: NO_ENCONTRADO,
  NO_SE_REVIERTE_UNA_REVERSA: NO_PROCESABLE,
  TRANSACCION_YA_REVERTIDA: EN_CONFLICTO,
  TRANSACCION_CON_DEVOLUCIONES: EN_CONFLICTO,
  SOLO_SE_DEVUELVE_UN_GASTO: NO_PROCESABLE,
  SOBRE_NO_ESTA_EN_EL_GASTO: NO_PROCESABLE,
  CATEGORIA_NO_ESTA_EN_EL_GASTO: NO_PROCESABLE,
  FALTA_CATEGORIA_DE_LA_DEVOLUCION: NO_PROCESABLE,
  DEVOLUCION_EXCEDE_LO_GASTADO: NO_PROCESABLE,
  CLAVE_DE_IDEMPOTENCIA_REUSADA: EN_CONFLICTO,
  PAGO_DE_TARJETA_NO_SE_MUEVE: NO_PROCESABLE,
  SIN_DIFERENCIA: NO_PROCESABLE,
  CUENTA_NO_SE_AJUSTA: NO_PROCESABLE,
  CUENTA_NO_SE_OCULTA: NO_PROCESABLE,
  CUENTA_NO_ES_DE_INVERSION: NO_PROCESABLE,
  SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO: EN_CONFLICTO,
  CORRECCION_DE_OTRO_TIPO: NO_PROCESABLE,
  MOVIMIENTOS_FUERA_DEL_PERIODO: EN_CONFLICTO,
  MOVIMIENTO_ENTRE_SOBRES_YA_DESHECHO: EN_CONFLICTO,
};

function detalleDe(error: ErrorDominio): object {
  return error instanceof FaltaDecisionDeNegativo ? { sobreId: error.sobreId, sobresIds: error.sobresIds } : {};
}

function estadoDeCliente(error: unknown): number | null {
  if (typeof error !== 'object' || error === null || !('status' in error) || typeof error.status !== 'number') {
    return null;
  }
  return error.status >= 400 && error.status < 500 ? error.status : null;
}

export const manejarErrores: ErrorRequestHandler = (error: unknown, _peticion, respuesta, _siguiente) => {
  if (error instanceof NoAutenticado) {
    respuesta.status(401).json({ codigo: error.codigo, mensaje: error.message });
    return;
  }
  if (error instanceof ZodError) {
    respuesta.status(400).json({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Revisa los datos enviados.',
      campos: error.issues.map((problema) => problema.path.join('.')),
    });
    return;
  }
  if (error instanceof ErrorDominio) {
    const codigo = error.codigo as CodigoDeErrorDominio;
    respuesta
      .status(ESTADO_POR_CODIGO[codigo])
      .json({ codigo: error.codigo, mensaje: error.message, ...detalleDe(error) });
    return;
  }
  const estado = estadoDeCliente(error);
  if (estado !== null) {
    respuesta.status(estado).json({ codigo: 'PETICION_INVALIDA', mensaje: 'No se pudo leer la petición.' });
    return;
  }
  console.error(error);
  respuesta.status(500).json({ codigo: 'ERROR_INTERNO', mensaje: 'Algo salió mal. Intenta de nuevo.' });
};
