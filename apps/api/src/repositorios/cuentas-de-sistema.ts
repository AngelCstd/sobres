import type { TipoCuenta } from './tipos.js';

export type CuentaDeSistemaBuscada = 'sin_categoria' | 'capital' | 'ajuste_gasto' | 'ajuste_ingreso';

export interface DefinicionDeCuentaDeSistema {
  readonly tipo: TipoCuenta;
  readonly rol: 'sin_categoria' | 'capital' | 'ajuste';
  readonly nombre: string;
}

export const CUENTAS_DE_SISTEMA: Readonly<Record<CuentaDeSistemaBuscada, DefinicionDeCuentaDeSistema>> = {
  sin_categoria: { tipo: 'gasto', rol: 'sin_categoria', nombre: 'Gastos' },
  capital: { tipo: 'capital', rol: 'capital', nombre: 'Capital' },
  ajuste_gasto: { tipo: 'gasto', rol: 'ajuste', nombre: 'Ajuste' },
  ajuste_ingreso: { tipo: 'ingreso', rol: 'ajuste', nombre: 'Ajuste' },
};

export function rolPorDefecto(tipo: TipoCuenta): DefinicionDeCuentaDeSistema['rol'] | null {
  return tipo === 'gasto' ? 'sin_categoria' : tipo === 'capital' ? 'capital' : null;
}
