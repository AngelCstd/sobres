import { centavos, negar } from '@presupuestos/dominio/dinero';
import { fechaRelativa } from '@/compartido/formato/fechas';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import type { CuentaLeida, MovimientoDeCuenta, TipoDeCuentaPropia } from '../esquemas/cuentas';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { relacionConPersona, type Tinte } from './pantalla-de-cuentas';
import { ICONO_POR_TIPO, TITULO_POR_TIPO } from './textos-de-cuentas';

export type FilaDeMovimiento = {
  readonly id: string;
  readonly href: string;
  readonly icono: string;
  readonly titulo: string;
  readonly detalle: string;
  readonly monto: string;
  readonly entra: boolean;
  readonly deshecha: boolean;
};

export type DiaDeMovimientos = { readonly dia: string; readonly filas: readonly FilaDeMovimiento[] };

export type DetalleDeCuenta = {
  readonly id: string;
  readonly tipo: TipoDeCuentaPropia;
  readonly titulo: string;
  readonly icono: string;
  readonly nombre: string;
  readonly etiqueta: string;
  readonly cifra: string;
  readonly tinte: Tinte;
  readonly datos: readonly { readonly etiqueta: string; readonly valor: string }[];
  readonly vacio: string;
  readonly dias: readonly DiaDeMovimientos[];
};

const CLASES: Readonly<Record<string, string>> = {
  saldo_inicial: 'Saldo inicial',
  ingreso: 'Ingreso',
  gasto: 'Gasto',
  transferencia: 'Entre cuentas',
  prestamo: 'Préstamo',
  cobro: 'Cobro',
  deuda: 'Te prestaron',
  pago_deuda: 'Pagaste lo que debías',
  pago_tarjeta: 'Pago de tarjeta',
  ajuste: 'Ajuste',
  devolucion: 'Devolución',
  reversa: 'Deshecho',
};

function conMayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-MX') + texto.slice(1);
}

function filaDe(movimiento: MovimientoDeCuenta, icono: string): FilaDeMovimiento {
  const clase = CLASES[movimiento.clase] ?? 'Movimiento';
  return {
    id: movimiento.id,
    href: RUTAS.movimiento(movimiento.id),
    icono: movimiento.categoria?.icono ?? icono,
    titulo: movimiento.descripcion ?? clase,
    detalle: movimiento.deshecha ? 'Deshecho' : (movimiento.categoria?.nombre ?? clase),
    monto: montoConSigno(movimiento.monto),
    entra: movimiento.monto > 0n,
    deshecha: movimiento.deshecha,
  };
}

export function diasDeMovimientos(movimientos: readonly MovimientoDeCuenta[], hoy: string, icono: string): DiaDeMovimientos[] {
  const dias: { fecha: string; dia: string; filas: FilaDeMovimiento[] }[] = [];
  for (const movimiento of movimientos.filter((fila) => fila.origen === 'transaccion')) {
    const ultimo = dias.at(-1);
    if (ultimo?.fecha === movimiento.fecha) {
      ultimo.filas.push(filaDe(movimiento, icono));
    } else {
      dias.push({ fecha: movimiento.fecha, dia: conMayuscula(fechaRelativa(movimiento.fecha, hoy)), filas: [filaDe(movimiento, icono)] });
    }
  }
  return dias.map(({ dia, filas }) => ({ dia, filas }));
}

function principal(cuenta: CuentaLeida, tipo: TipoDeCuentaPropia): { readonly etiqueta: string; readonly cifra: string; readonly tinte: Tinte } {
  switch (tipo) {
    case 'tarjeta':
      return cuenta.saldo < 0n ? { etiqueta: 'Debes', cifra: montoCorto(negar(cuenta.saldo)), tinte: 'debe' } : { etiqueta: 'No debes nada', cifra: montoCorto(cuenta.saldo), tinte: 'normal' };
    case 'persona': {
      const relacion = relacionConPersona(cuenta.saldo);
      return { etiqueta: relacion.detalle, cifra: montoCorto(cuenta.saldo < 0n ? negar(cuenta.saldo) : cuenta.saldo), tinte: relacion.tinte };
    }
    case 'ingreso':
      return { etiqueta: 'Te llegó este periodo', cifra: montoCorto(cuenta.entroEstePeriodo ?? centavos(0n)), tinte: 'normal' };
    case 'efectivo':
    case 'inversion':
      return { etiqueta: 'Saldo', cifra: montoCorto(cuenta.saldo), tinte: 'normal' };
  }
}

const VACIOS: Readonly<Record<TipoDeCuentaPropia, (nombre: string) => string>> = {
  efectivo: (nombre) => `Aquí verás lo que entra y sale de ${nombre}.`,
  tarjeta: (nombre) => `Aquí verás lo que pagas con ${nombre}.`,
  inversion: (nombre) => `Aquí verás lo que metes a ${nombre} y lo que ganas o pierdes.`,
  persona: (nombre) => `Aquí verás lo que le prestas a ${nombre} y lo que te presta.`,
  ingreso: (nombre) => `Aquí verás lo que te llega de ${nombre}.`,
};

export function detalleDeCuenta(cuenta: CuentaLeida & { readonly tipo: TipoDeCuentaPropia }, movimientos: readonly MovimientoDeCuenta[], hoy: string): DetalleDeCuenta {
  const icono = cuenta.icono ?? ICONO_POR_TIPO[cuenta.tipo];
  const datos =
    cuenta.tipo === 'tarjeta' && cuenta.diaDeCorte !== null && cuenta.diaLimite !== null
      ? [
          { etiqueta: 'Día de corte', valor: `Cada ${String(cuenta.diaDeCorte)}` },
          { etiqueta: 'Día límite', valor: `Cada ${String(cuenta.diaLimite)}` },
        ]
      : [];
  return {
    id: cuenta.id,
    tipo: cuenta.tipo,
    titulo: TITULO_POR_TIPO[cuenta.tipo],
    icono,
    nombre: cuenta.nombre,
    ...principal(cuenta, cuenta.tipo),
    datos,
    vacio: VACIOS[cuenta.tipo](cuenta.nombre),
    dias: diasDeMovimientos(movimientos, hoy, icono),
  };
}
