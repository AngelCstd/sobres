import { TIPOS_DE_CUENTA, textoDelTipo } from '@/funcionalidades/onboarding/servicios/textos-del-onboarding';
import type { TipoDeCuentaPropia } from '../esquemas/cuentas';

export const ICONO_POR_TIPO: Readonly<Record<TipoDeCuentaPropia, string>> = {
  efectivo: '💵',
  tarjeta: '💳',
  inversion: '📈',
  persona: '🙂',
  ingreso: '💼',
};

export const TITULO_POR_TIPO: Readonly<Record<TipoDeCuentaPropia, string>> = {
  efectivo: 'Cuenta',
  tarjeta: 'Tarjeta',
  inversion: 'Inversión',
  persona: 'Persona',
  ingreso: 'Fuente de ingreso',
};

export function esTipoPropio(tipo: string): tipo is TipoDeCuentaPropia {
  return tipo === 'efectivo' || tipo === 'tarjeta' || tipo === 'inversion' || tipo === 'persona' || tipo === 'ingreso';
}

export const EJEMPLO_DE_NOMBRE: Readonly<Record<TipoDeCuentaPropia, string>> = {
  efectivo: 'BBVA débito',
  tarjeta: 'BBVA Azul',
  inversion: 'GBM',
  persona: 'Ian',
  ingreso: 'Sueldo',
};

export const GRUPO_DE_ICONOS_POR_TIPO: Readonly<Record<TipoDeCuentaPropia, string>> = {
  efectivo: 'Dinero',
  tarjeta: 'Dinero',
  inversion: 'Dinero',
  persona: 'Personas',
  ingreso: 'Educación y trabajo',
};

export type TextoDeTipoDeCuenta = { readonly valor: TipoDeCuentaPropia; readonly texto: string; readonly queEs: string; readonly ejemplo: string };

export const TIPOS_PARA_CREAR: readonly TextoDeTipoDeCuenta[] = [
  ...TIPOS_DE_CUENTA,
  {
    valor: 'inversion',
    texto: 'Inversión',
    queEs: 'Dinero invertido que sigue siendo tuyo y respalda tus sobres, normalmente el de ahorro. Cada periodo actualizas su saldo y ves si ganaste o perdiste.',
    ejemplo: 'Ej.: GBM, Cetes, un fondo.',
  },
];

export function textoDelTipoDeCuenta(tipo: TipoDeCuentaPropia): TextoDeTipoDeCuenta {
  return TIPOS_PARA_CREAR.find((opcion) => opcion.valor === tipo) ?? textoDelTipo('efectivo');
}

export function tipoDeLaRuta(tipo: string | readonly string[] | undefined): TipoDeCuentaPropia | null {
  return typeof tipo === 'string' && esTipoPropio(tipo) ? tipo : null;
}
