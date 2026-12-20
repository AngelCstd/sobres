import { esColorDeCategoria } from '@presupuestos/dominio/categorias';
import { negar } from '@presupuestos/dominio/dinero';
import { fechaRelativa } from '@/compartido/formato/fechas';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import type { Tono } from '@/compartido/ui/tonos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { NOMBRE_DE_POR_REPARTIR } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { type FilaDeSobresLeida, type FilaDeTransaccionLeida, type FilaLeida, TIPOS_DE_FILTRO, type TipoDeFiltro } from '../esquemas/historial';
import { iconoDeLaClase, nombreDeLaClase } from './textos-del-historial';

export type FilaDelHistorial = {
  readonly id: string;
  readonly href: string;
  readonly icono: string;
  readonly tono: Tono | null;
  readonly titulo: string;
  readonly detalle: string;
  readonly monto: string;
  readonly entra: boolean;
  readonly deshecha: boolean;
};

export type DiaDelHistorial = {
  readonly fecha: string;
  readonly dia: string;
  readonly filas: readonly FilaDelHistorial[];
};

export type Filtro = {
  readonly tipo: TipoDeFiltro | null;
  readonly buscar: string;
};

export const POR_PAGINA = 30;

export function plegar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es-MX')
    .trim();
}

function conMayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-MX') + texto.slice(1);
}

function filaDeTransaccion(fila: FilaDeTransaccionLeida): FilaDelHistorial {
  const color = fila.categoria?.color ?? null;
  const queFue = fila.sobres.length > 1 ? `${String(fila.sobres.length)} partes` : (fila.categoria?.nombre ?? nombreDeLaClase(fila.clase));
  return {
    id: fila.id,
    href: RUTAS.movimiento(fila.id),
    icono: fila.categoria?.icono ?? iconoDeLaClase(fila.clase),
    tono: color !== null && esColorDeCategoria(color) ? color : null,
    titulo: fila.descripcion,
    detalle: fila.deshecha ? 'Deshecho' : [queFue, fila.cuenta?.nombre].filter((parte) => parte !== undefined).join(' · '),
    monto: fila.clase === 'transferencia' ? montoCorto(fila.monto < 0n ? negar(fila.monto) : fila.monto) : montoConSigno(fila.monto),
    entra: fila.monto > 0n && fila.clase !== 'transferencia',
    deshecha: fila.deshecha,
  };
}

function nombreDelSobre(sobre: { readonly nombre: string } | null): string {
  return sobre?.nombre ?? NOMBRE_DE_POR_REPARTIR;
}

function filaDeSobres(fila: FilaDeSobresLeida): FilaDelHistorial {
  const base = {
    id: fila.id,
    href: RUTAS.movimientoEntreSobres(fila.id),
    tono: null,
    deshecha: fila.deshecha,
  };
  switch (fila.clase) {
    case 'asignacion':
      return {
        ...base,
        icono: '✉️',
        titulo: nombreDelSobre(fila.hacia),
        detalle: `Metiste desde ${NOMBRE_DE_POR_REPARTIR}`,
        monto: `+${montoCorto(fila.monto)}`,
        entra: true,
      };
    case 'tarjeta':
    case 'pago_tarjeta':
      return {
        ...base,
        icono: '💳',
        titulo: nombreDelSobre(fila.hacia),
        detalle: 'Apartaste para la tarjeta',
        monto: `+${montoCorto(fila.monto)}`,
        entra: true,
      };
    case 'cierre':
    case 'cobertura':
      return {
        ...base,
        icono: '🗓️',
        titulo: `${nombreDelSobre(fila.desde)} → ${nombreDelSobre(fila.hacia)}`,
        detalle: 'Al cerrar el periodo',
        monto: montoCorto(fila.monto),
        entra: false,
      };
    default:
      return {
        ...base,
        icono: '🔀',
        titulo: `${nombreDelSobre(fila.desde)} → ${nombreDelSobre(fila.hacia)}`,
        detalle: 'Moviste entre sobres',
        monto: montoCorto(fila.monto),
        entra: false,
      };
  }
}

export function filaDelHistorial(fila: FilaLeida): FilaDelHistorial {
  if (fila.origen === 'transaccion') {
    return filaDeTransaccion(fila);
  }
  const deSobres = filaDeSobres(fila);
  return fila.deshecha ? { ...deSobres, detalle: 'Deshecho' } : deSobres;
}

export function diasDelHistorial(filas: readonly FilaLeida[], hoy: string): DiaDelHistorial[] {
  const dias: { fecha: string; dia: string; filas: FilaDelHistorial[] }[] = [];
  for (const fila of filas) {
    const ultimo = dias.at(-1);
    if (ultimo?.fecha === fila.fecha) {
      ultimo.filas.push(filaDelHistorial(fila));
    } else {
      dias.push({
        fecha: fila.fecha,
        dia: conMayuscula(fechaRelativa(fila.fecha, hoy)),
        filas: [filaDelHistorial(fila)],
      });
    }
  }
  return dias;
}

export function rutaDeMovimientos(filtro: Filtro, cursor: string | null): string {
  const parametros = new URLSearchParams();
  if (filtro.tipo !== null) {
    parametros.set('tipo', filtro.tipo);
  }
  const buscar = plegar(filtro.buscar);
  if (buscar !== '') {
    parametros.set('buscar', buscar);
  }
  if (cursor !== null) {
    parametros.set('cursor', cursor);
  }
  parametros.set('limite', String(POR_PAGINA));
  return `/movimientos?${parametros.toString()}`;
}

export function enlaceDelFiltro(filtro: Filtro): string {
  const parametros = new URLSearchParams();
  if (filtro.tipo !== null) {
    parametros.set('tipo', filtro.tipo);
  }
  if (filtro.buscar.trim() !== '') {
    parametros.set('buscar', filtro.buscar.trim());
  }
  const texto = parametros.toString();
  return texto === '' ? RUTAS.historial : `${RUTAS.historial}?${texto}`;
}

export function hayFiltro(filtro: Filtro): boolean {
  return filtro.tipo !== null || filtro.buscar.trim() !== '';
}

function primero(valor: string | readonly string[] | undefined): string {
  return typeof valor === 'string' ? valor : (valor?.[0] ?? '');
}

export function filtroDeLaRuta(parametros: Readonly<Record<string, string | readonly string[] | undefined>>): Filtro {
  const tipo = primero(parametros.tipo);
  const elegido = TIPOS_DE_FILTRO.find((opcion) => opcion === tipo) ?? null;
  return { tipo: elegido, buscar: primero(parametros.buscar).slice(0, 100) };
}
