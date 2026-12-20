import { type Centavos, centavos } from '@presupuestos/dominio/dinero';
import { fechaRelativa } from '@/compartido/formato/fechas';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import type { MovimientoDelSobre, SobreLeido } from '../esquemas/sobres';
import { type Barra, ICONO_DE_SOBRE } from './pantalla-de-sobres';
import { porcentaje } from './porcentajes';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

export type Dato = { readonly etiqueta: string; readonly valor: string; readonly bien?: boolean };

export type FilaDeMovimiento = { readonly id: string; readonly href: string | null; readonly titulo: string; readonly detalle: string; readonly monto: string; readonly entra: boolean };

export type DiaDeMovimientos = { readonly dia: string; readonly filas: readonly FilaDeMovimiento[] };

export type DetalleDelSobre = {
  readonly id: string;
  readonly tipo: 'gasto' | 'ahorro';
  readonly nombre: string;
  readonly descripcion?: string | null;
  readonly icono: string;
  readonly meta: string;
  readonly subtitulo: string;
  readonly principal: { readonly etiqueta: string; readonly cifra: string; readonly barra: Barra | null };
  readonly datos: readonly Dato[];
  readonly vacio: boolean;
  readonly falta: Centavos;
  readonly libre: Centavos;
  readonly dias: readonly DiaDeMovimientos[];
};

const TITULOS: Readonly<Record<string, string>> = {
  asignacion: 'Metiste dinero',
  mover: 'Moviste dinero',
  saldo_inicial: 'Saldo inicial',
  cierre: 'Cierre de periodo',
  cobertura: 'Cubriste un faltante',
  prestamo: 'Préstamo',
  cobro: 'Te pagaron',
  ingreso: 'Ingreso',
};

const DETALLES: Readonly<Record<string, string>> = {
  asignacion: 'Desde sin sobre',
  mover: 'Entre sobres',
  gasto: 'Gasto',
  tarjeta: 'Gasto con tarjeta',
  prestamo: 'Préstamo',
};

function filaDe(movimiento: MovimientoDelSobre, indice: number): FilaDeMovimiento {
  const titulo = movimiento.descripcion ?? TITULOS[movimiento.clase] ?? 'Movimiento';
  return {
    id: `${movimiento.transaccionId ?? movimiento.fecha}-${String(indice)}`,
    href: movimiento.transaccionId === null ? null : RUTAS.movimiento(movimiento.transaccionId),
    titulo: movimiento.clase === 'asignacion' ? 'Metiste dinero' : titulo,
    detalle: DETALLES[movimiento.clase] ?? '',
    monto: montoConSigno(movimiento.monto),
    entra: movimiento.monto > 0n,
  };
}

function conMayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-MX') + texto.slice(1);
}

export function diasDeMovimientos(movimientos: readonly MovimientoDelSobre[], hoy: string): DiaDeMovimientos[] {
  const ordenados = [...movimientos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const dias: { dia: string; fecha: string; filas: FilaDeMovimiento[] }[] = [];
  ordenados.forEach((movimiento, indice) => {
    const ultimo = dias.at(-1);
    const fila = filaDe(movimiento, indice);
    if (ultimo?.fecha === movimiento.fecha) {
      ultimo.filas.push(fila);
      return;
    }
    dias.push({ dia: conMayuscula(fechaRelativa(movimiento.fecha, hoy)), fecha: movimiento.fecha, filas: [fila] });
  });
  return dias.map(({ dia, filas }) => ({ dia, filas }));
}

export function detalleDelSobre({ sobre, estado }: SobreLeido, movimientos: readonly MovimientoDelSobre[], hoy: string): DetalleDelSobre {
  const base = { id: sobre.id, nombre: sobre.nombre, descripcion: sobre.descripcion, icono: sobre.icono ?? ICONO_DE_SOBRE, meta: montoCorto(sobre.montoObjetivo), dias: diasDeMovimientos(movimientos, hoy) };
  if (sobre.tipo === 'ahorro') {
    return {
      ...base,
      tipo: 'ahorro',
      subtitulo: 'Para ahorrar · meta',
      principal: { etiqueta: 'Llevas ahorrado', cifra: montoCorto(estado.acumulado), barra: null },
      datos: [
        { etiqueta: 'Este periodo', valor: montoCorto(estado.aportadoEstePeriodo) },
        estado.falta <= 0n ? { etiqueta: 'Falta este periodo', valor: '$0 ✓', bien: true } : { etiqueta: 'Falta este periodo', valor: montoCorto(estado.falta) },
      ],
      vacio: estado.acumulado === 0n && movimientos.length === 0,
      falta: estado.falta,
      libre: estado.acumulado,
    };
  }
  const meta = sobre.montoObjetivo > 0n ? sobre.montoObjetivo : estado.asignado;
  const porGastar = sobre.montoObjetivo - estado.gastado;
  return {
    ...base,
    tipo: 'gasto',
    subtitulo: 'Meta del periodo',
    principal: {
      etiqueta: 'Libre para gastar',
      cifra: montoCorto(estado.disponible),
      barra: { metiste: porcentaje(estado.asignado, meta), gastaste: porcentaje(estado.gastado, meta) },
    },
    datos: [
      { etiqueta: 'Metiste', valor: montoCorto(estado.asignado) },
      { etiqueta: 'Falta meter', valor: montoCorto(estado.falta) },
      { etiqueta: 'Gastaste', valor: montoCorto(estado.gastado) },
      { etiqueta: 'Te falta gastar de la meta', valor: montoCorto(centavos(porGastar > 0n ? porGastar : 0n)) },
    ],
    vacio: estado.asignado === 0n && movimientos.length === 0,
    falta: estado.falta,
    libre: estado.disponible,
  };
}
