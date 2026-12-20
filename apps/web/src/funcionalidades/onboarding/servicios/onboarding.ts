import type { Centavos } from '@presupuestos/dominio/dinero';
import type { Tono } from '@/compartido/ui/tonos';
import { nombreUsado } from './nombres';

export const PASOS = ['bienvenida', 'periodo', 'cuenta', 'sobre', 'categoria', 'gasto', 'prestamo', 'resumen'] as const;

export type Paso = (typeof PASOS)[number];

export const POR_REPARTIR = 'por-repartir';

export type PeriodoDemo = {
  readonly nombre: string;
  readonly inicia: string;
  readonly termina: string;
};

export type CuentaDemo =
  | { readonly id: string; readonly tipo: 'efectivo'; readonly nombre: string; readonly saldo: Centavos }
  | {
      readonly id: string;
      readonly tipo: 'tarjeta';
      readonly nombre: string;
      readonly diaDeCorte: number;
      readonly diaLimite: number;
      readonly deuda: Centavos;
    }
  | { readonly id: string; readonly tipo: 'persona'; readonly nombre: string; readonly meDebe: Centavos }
  | { readonly id: string; readonly tipo: 'ingreso'; readonly nombre: string };

export type TipoDeCuenta = CuentaDemo['tipo'];

export type SobreDemo = {
  readonly id: string;
  readonly nombre: string;
  readonly tipo: 'gasto' | 'ahorro';
  readonly meta: Centavos;
  readonly asignado: Centavos;
};

export type CategoriaDemo = {
  readonly id: string;
  readonly nombre: string;
  readonly tono: Tono;
  readonly icono: string;
};

export type ParteDemo =
  | {
      readonly tipo: 'gasto';
      readonly monto: Centavos;
      readonly sobreId: string;
      readonly categoriaId: string | null;
      readonly nota: string;
    }
  | {
      readonly tipo: 'prestamo';
      readonly monto: Centavos;
      readonly sobreId: string;
      readonly personaId: string;
      readonly nota: string;
    };

export type PagoDemo = {
  readonly id: string;
  readonly cuentaId: string;
  readonly descripcion: string;
  readonly fecha: string;
  readonly partes: readonly ParteDemo[];
};

export type EstadoDeOnboarding = {
  readonly paso: Paso;
  readonly periodo: PeriodoDemo | null;
  readonly cuentas: readonly CuentaDemo[];
  readonly sobres: readonly SobreDemo[];
  readonly categorias: readonly CategoriaDemo[];
  readonly pagos: readonly PagoDemo[];
};

export type AccionDeOnboarding =
  | { readonly tipo: 'empezar' }
  | { readonly tipo: 'guardarPeriodo'; readonly periodo: PeriodoDemo }
  | { readonly tipo: 'agregarCuenta'; readonly cuenta: CuentaDemo }
  | { readonly tipo: 'agregarSobre'; readonly sobre: SobreDemo }
  | { readonly tipo: 'agregarCategoria'; readonly categoria: CategoriaDemo }
  | { readonly tipo: 'registrarPago'; readonly pago: PagoDemo }
  | { readonly tipo: 'continuar' }
  | { readonly tipo: 'regresar' }
  | { readonly tipo: 'reiniciar' };

export const ESTADO_INICIAL_DE_ONBOARDING: EstadoDeOnboarding = {
  paso: 'bienvenida',
  periodo: null,
  cuentas: [],
  sobres: [],
  categorias: [],
  pagos: [],
};

const PASO_OPCIONAL: ReadonlySet<Paso> = new Set(['categoria', 'gasto', 'prestamo']);

function indiceDe(paso: Paso): number {
  return PASOS.indexOf(paso);
}

function pasoSiguiente(paso: Paso): Paso {
  return PASOS[Math.min(indiceDe(paso) + 1, PASOS.length - 1)] ?? paso;
}

function pasoAnterior(paso: Paso): Paso {
  return PASOS[Math.max(indiceDe(paso) - 1, 0)] ?? paso;
}

export function puedeContinuar(estado: EstadoDeOnboarding): boolean {
  switch (estado.paso) {
    case 'bienvenida':
      return true;
    case 'periodo':
      return estado.periodo !== null;
    case 'cuenta':
      return estado.cuentas.some((cuenta) => cuenta.tipo === 'efectivo');
    case 'sobre':
      return estado.sobres.length > 0;
    case 'resumen':
      return false;
    default:
      return PASO_OPCIONAL.has(estado.paso);
  }
}

function nombreLibre(lista: readonly { readonly nombre: string }[], nombre: string): boolean {
  return !nombreUsado(
    lista.map((elemento) => elemento.nombre),
    nombre,
  );
}

export function avanzarOnboarding(estado: EstadoDeOnboarding, accion: AccionDeOnboarding): EstadoDeOnboarding {
  switch (accion.tipo) {
    case 'empezar':
      return estado.paso === 'bienvenida' ? { ...estado, paso: 'periodo' } : estado;
    case 'guardarPeriodo':
      return estado.paso === 'periodo' ? { ...estado, periodo: accion.periodo, paso: 'cuenta' } : estado;
    case 'agregarCuenta':
      return nombreLibre(estado.cuentas, accion.cuenta.nombre) ? { ...estado, cuentas: [...estado.cuentas, accion.cuenta] } : estado;
    case 'agregarSobre':
      return nombreLibre(estado.sobres, accion.sobre.nombre) ? { ...estado, sobres: [...estado.sobres, accion.sobre] } : estado;
    case 'agregarCategoria':
      return nombreLibre(estado.categorias, accion.categoria.nombre)
        ? { ...estado, categorias: [...estado.categorias, accion.categoria] }
        : estado;
    case 'registrarPago':
      return { ...estado, pagos: [...estado.pagos, accion.pago], paso: pasoSiguiente(estado.paso) };
    case 'continuar':
      return puedeContinuar(estado) ? { ...estado, paso: pasoSiguiente(estado.paso) } : estado;
    case 'regresar':
      return { ...estado, paso: pasoAnterior(estado.paso) };
    case 'reiniciar':
      return ESTADO_INICIAL_DE_ONBOARDING;
  }
}

export function progresoDe(paso: Paso): { readonly actual: number; readonly total: number } {
  const total = PASOS.length - 2;
  return { actual: Math.min(Math.max(indiceDe(paso), 0), total), total };
}
