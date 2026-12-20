import type { Centavos, ClasePresupuesto, ColorDeCategoria } from '@presupuestos/dominio';

export type TipoCuenta = 'efectivo' | 'tarjeta' | 'persona' | 'ingreso' | 'gasto' | 'capital';
export type TipoSobre = 'gasto' | 'ahorro' | 'por_repartir' | 'pago_tarjeta';
export type ClaseTransaccion =
  | 'ingreso'
  | 'gasto'
  | 'transferencia'
  | 'prestamo'
  | 'cobro'
  | 'deuda'
  | 'pago_deuda'
  | 'saldo_inicial'
  | 'reversa'
  | 'pago_dividido'
  | 'devolucion'
  | 'ajuste';

export interface Cuenta {
  readonly id: string;
  readonly tipo: TipoCuenta;
}

export interface Sobre {
  readonly id: string;
  readonly tipo: TipoSobre;
  readonly cuentaTarjetaId: string | null;
}

export interface Periodo {
  readonly id: string;
  readonly inicia: string;
  readonly termina: string;
  readonly cerrado: boolean;
}

export type TipoCuentaPropia = 'efectivo' | 'tarjeta' | 'persona' | 'ingreso' | 'gasto';
export type TipoSobrePropio = 'gasto' | 'ahorro';

export interface CuentaConSaldo extends Cuenta {
  readonly nombre: string;
  readonly saldo: Centavos;
  readonly diaDeCorte: number | null;
  readonly diaLimite: number | null;
  readonly icono: string | null;
  readonly esInversion: boolean;
  readonly oculta: boolean;
  readonly archivada: boolean;
}

export interface SobreDetallado extends Sobre {
  readonly nombre: string;
  readonly montoObjetivo: Centavos;
  readonly icono: string | null;
  readonly descripcion: string | null;
  readonly archivado: boolean;
}

export interface OpcionesDeLista {
  readonly incluirArchivados?: boolean;
}

export interface CuentaEditable extends Cuenta {
  readonly esSistema: boolean;
  readonly archivada: boolean;
}

export interface SobreEditable extends Sobre {
  readonly archivado: boolean;
}

export interface CambiosDeCuenta {
  readonly nombre?: string;
  readonly icono?: string | null;
  readonly color?: ColorDeCategoria | null;
  readonly oculta?: boolean;
  readonly archivada?: boolean;
}

export interface CambiosDeSobre {
  readonly nombre?: string;
  readonly icono?: string | null;
  readonly descripcion?: string | null;
  readonly montoObjetivo?: Centavos;
  readonly archivado?: boolean;
}

export interface PeriodoConNombre extends Periodo {
  readonly nombre: string;
}

export interface MovimientoDeCuenta {
  readonly transaccionId: string;
  readonly fecha: string;
  readonly descripcion: string;
  readonly notas: string | null;
  readonly notasDeLaParte: string | null;
  readonly clase: ClaseTransaccion;
  readonly monto: Centavos;
}

export interface CategoriaConGasto {
  readonly id: string;
  readonly nombre: string;
  readonly sinCategoria: boolean;
  readonly color: ColorDeCategoria | null;
  readonly icono: string | null;
  readonly archivada: boolean;
  readonly gastado: Centavos;
}

export interface MovimientoDeSobreGuardado {
  readonly sobreId: string;
  readonly periodoId: string;
  readonly fecha: string;
  readonly clase: ClasePresupuesto;
  readonly monto: Centavos;
  readonly transaccionId: string | null;
  readonly descripcion: string | null;
  readonly notas: string | null;
}
