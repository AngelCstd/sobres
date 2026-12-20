import { type ColorDeCategoria, CuentaNoEsTarjeta, CuentaNoSeOculta, validarDiasDeTarjeta } from '@presupuestos/dominio';
import type { Cuenta, Repositorios, TipoCuentaPropia } from '../repositorios/index.js';
import { TIPOS_DE_CUENTA_OCULTABLES } from './editar-cuentas.js';

export interface PedidoDeCuenta {
  readonly usuarioId: string;
  readonly nombre: string;
  readonly tipo: TipoCuentaPropia;
  readonly diaDeCorte?: number | null;
  readonly diaLimite?: number | null;
  readonly color?: ColorDeCategoria | null;
  readonly icono?: string | null;
  readonly esInversion?: boolean;
  readonly oculta?: boolean;
}

export function crearCuenta(repos: Repositorios, pedido: PedidoDeCuenta): Promise<Cuenta> {
  if ((pedido.diaDeCorte ?? null) !== null || (pedido.diaLimite ?? null) !== null) {
    if (pedido.tipo !== 'tarjeta') {
      throw new CuentaNoEsTarjeta();
    }
    validarDiasDeTarjeta({ diaDeCorte: pedido.diaDeCorte ?? 0, diaLimite: pedido.diaLimite ?? 0 });
  }
  if (pedido.oculta === true && !TIPOS_DE_CUENTA_OCULTABLES.includes(pedido.tipo)) {
    throw new CuentaNoSeOculta();
  }
  return repos.cuentas.crear(pedido);
}
