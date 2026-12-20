import { type Centavos, centavos, formatearMonto } from '@presupuestos/dominio/dinero';
import { montoCorto } from '@/compartido/formato/montos';
import type { CuentaLeida, TipoDeCuentaPropia } from '../esquemas/cuentas';
import { esTipoPropio, ICONO_POR_TIPO } from './textos-de-cuentas';

export type Tinte = 'normal' | 'entra' | 'debe';

export type FilaDeCuenta = {
  readonly id: string;
  readonly icono: string;
  readonly nombre: string;
  readonly detalle: string;
  readonly monto: string;
  readonly tinte: Tinte;
};

export type GrupoDeCuentas = {
  readonly tipo: TipoDeCuentaPropia;
  readonly titulo: string;
  readonly ayuda: string | null;
  readonly vacio: string;
  readonly filas: readonly FilaDeCuenta[];
};

export type PantallaDeCuentas = { readonly tienesHoy: string; readonly vacia: boolean; readonly grupos: readonly GrupoDeCuentas[] };

function filaDeEfectivo(cuenta: CuentaLeida): FilaDeCuenta {
  return { id: cuenta.id, icono: cuenta.icono ?? ICONO_POR_TIPO.efectivo, nombre: cuenta.nombre, detalle: 'Efectivo o débito', monto: montoCorto(cuenta.saldo), tinte: 'normal' };
}

function detalleDeTarjeta(cuenta: CuentaLeida): string {
  if (cuenta.diaDeCorte === null || cuenta.diaLimite === null) {
    return 'Tarjeta de crédito';
  }
  return `Corte el ${String(cuenta.diaDeCorte)} · pagas el ${String(cuenta.diaLimite)}`;
}

function filaDeInversion(cuenta: CuentaLeida): FilaDeCuenta {
  return { id: cuenta.id, icono: cuenta.icono ?? ICONO_POR_TIPO.inversion, nombre: cuenta.nombre, detalle: 'Inversión', monto: montoCorto(cuenta.saldo), tinte: 'normal' };
}

function conOculta(armar: (cuenta: CuentaLeida) => FilaDeCuenta): (cuenta: CuentaLeida) => FilaDeCuenta {
  return (cuenta) => {
    const fila = armar(cuenta);
    return cuenta.oculta ? { ...fila, detalle: `${fila.detalle} · Oculta en inicio` } : fila;
  };
}

function filaDeTarjeta(cuenta: CuentaLeida): FilaDeCuenta {
  return { id: cuenta.id, icono: cuenta.icono ?? ICONO_POR_TIPO.tarjeta, nombre: cuenta.nombre, detalle: detalleDeTarjeta(cuenta), monto: montoCorto(cuenta.saldo), tinte: 'normal' };
}

export function relacionConPersona(saldo: Centavos): { readonly detalle: string; readonly tinte: Tinte } {
  if (saldo > 0n) {
    return { detalle: 'Te debe', tinte: 'entra' };
  }
  return saldo < 0n ? { detalle: 'Le debes', tinte: 'normal' } : { detalle: 'Están a mano', tinte: 'normal' };
}

function filaDePersona(cuenta: CuentaLeida): FilaDeCuenta {
  const relacion = relacionConPersona(cuenta.saldo);
  return { id: cuenta.id, icono: cuenta.icono ?? ICONO_POR_TIPO.persona, nombre: cuenta.nombre, detalle: relacion.detalle, monto: montoCorto(cuenta.saldo), tinte: relacion.tinte };
}

function filaDeIngreso(cuenta: CuentaLeida): FilaDeCuenta {
  const entro = cuenta.entroEstePeriodo ?? centavos(0n);
  return {
    id: cuenta.id,
    icono: cuenta.icono ?? ICONO_POR_TIPO.ingreso,
    nombre: cuenta.nombre,
    detalle: entro > 0n ? 'Te llegó este periodo' : 'Nada este periodo',
    monto: entro > 0n ? `+${montoCorto(entro)}` : '$0',
    tinte: entro > 0n ? 'entra' : 'normal',
  };
}

const ARMADO: Readonly<Record<TipoDeCuentaPropia, { readonly titulo: string; readonly ayuda: string | null; readonly vacio: string; readonly fila: (cuenta: CuentaLeida) => FilaDeCuenta }>> = {
  efectivo: { titulo: 'Efectivo y débito', ayuda: null, vacio: 'Agrega dónde tienes tu dinero: tu cartera, tu cuenta del banco.', fila: conOculta(filaDeEfectivo) },
  tarjeta: { titulo: 'Tarjetas de crédito', ayuda: null, vacio: 'Si usas tarjeta de crédito, agrégala para saber cuánto debes.', fila: conOculta(filaDeTarjeta) },
  inversion: { titulo: 'Inversiones', ayuda: null, vacio: 'Si tienes dinero invertido, como GBM o Cetes, agrégalo para que respalde tu ahorro.', fila: conOculta(filaDeInversion) },
  persona: { titulo: 'Personas', ayuda: null, vacio: 'Agrega a quien le prestas o te presta.', fila: filaDePersona },
  ingreso: { titulo: 'De dónde te llega dinero', ayuda: 'Lo que te llegó en este periodo. Arriba ves saldos actuales.', vacio: 'Agrega tu sueldo u otras fuentes de dinero.', fila: filaDeIngreso },
};

export function pantallaDeCuentas(cuentas: readonly CuentaLeida[]): PantallaDeCuentas {
  const propias = cuentas.filter((cuenta) => !cuenta.archivada && esTipoPropio(cuenta.tipo));
  const tienes = propias.filter((cuenta) => !cuenta.oculta && (cuenta.tipo === 'efectivo' || cuenta.tipo === 'tarjeta' || cuenta.tipo === 'inversion')).reduce<bigint>((suma, cuenta) => suma + cuenta.saldo, 0n);
  return {
    tienesHoy: formatearMonto(centavos(tienes)),
    vacia: propias.length === 0,
    grupos: (['efectivo', 'tarjeta', 'inversion', 'persona', 'ingreso'] as const)
      .map((tipo) => ({
        tipo,
        titulo: ARMADO[tipo].titulo,
        ayuda: ARMADO[tipo].ayuda,
        vacio: ARMADO[tipo].vacio,
        filas: propias.filter((cuenta) => cuenta.tipo === tipo).map(ARMADO[tipo].fila),
      }))
      .filter((grupo) => grupo.tipo !== 'inversion' || grupo.filas.length > 0),
  };
}
