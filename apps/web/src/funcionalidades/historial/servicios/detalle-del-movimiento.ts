import { esColorDeCategoria } from '@presupuestos/dominio/categorias';
import { type Centavos, centavos, negar } from '@presupuestos/dominio/dinero';
import { fechaCorta, fechaLarga } from '@/compartido/formato/fechas';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import type { Tono } from '@/compartido/ui/tonos';
import { NOMBRE_DE_POR_REPARTIR } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import type { GrupoDeSobresLeido, TransaccionLeida } from '../esquemas/historial';
import { iconoDeLaClase, nombreDeLaClase } from './textos-del-historial';

type LineaDeCuenta = TransaccionLeida['cuentas'][number];
type LineaDeSobre = TransaccionLeida['sobres'][number];

export type ParteDelMovimiento = {
  readonly clave: string;
  readonly icono: string;
  readonly tono: Tono | null;
  readonly titulo: string;
  readonly detalle: string;
  readonly monto: string;
};

export type DatoDelMovimiento = {
  readonly etiqueta: string;
  readonly valor: string;
};

export type DetalleDelMovimiento = {
  readonly id: string;
  readonly icono: string;
  readonly tono: Tono | null;
  readonly cifra: string;
  readonly entra: boolean;
  readonly titulo: string;
  readonly etiqueta: string;
  readonly datos: readonly DatoDelMovimiento[];
  readonly partes: readonly ParteDelMovimiento[];
  readonly aclaracion: string | null;
  readonly notas: string | null;
  readonly deshecha: boolean;
  readonly deshechaEn: string | null;
  readonly corrigeId: string | null;
  readonly corregidaPorId: string | null;
  readonly sePuedeDeshacer: boolean;
  readonly sePuedeCorregir: boolean;
};

export type ParEmparejado = {
  readonly destino: LineaDeCuenta;
  readonly sobre: { readonly sobreId: string; readonly nombre: string } | null;
};

const PROPIAS = new Set(['efectivo', 'tarjeta']);
const SOBRES_QUE_DAN = new Set(['gasto', 'ahorro']);
const CORREGIBLES = new Set(['gasto', 'pago_dividido', 'prestamo', 'deuda', 'ingreso', 'transferencia']);
const SIN_DESHACER = new Set(['reversa', 'saldo_inicial']);

function absoluto(monto: Centavos): Centavos {
  return monto < 0n ? negar(monto) : monto;
}

function tonoDe(color: string | null): Tono | null {
  return color !== null && esColorDeCategoria(color) ? color : null;
}

export function lineasPropias(transaccion: TransaccionLeida): readonly LineaDeCuenta[] {
  return transaccion.cuentas.filter((linea) => PROPIAS.has(linea.tipo) && !linea.esSistema);
}

function sobresQueDieron(transaccion: TransaccionLeida): LineaDeSobre[] {
  return transaccion.sobres.filter((linea) => linea.monto < 0n && SOBRES_QUE_DAN.has(linea.tipo));
}

export function partesEmparejadas(transaccion: TransaccionLeida): readonly ParEmparejado[] {
  if (transaccion.partes.length > 0) {
    return transaccion.partes.map((parte) => ({
      destino: {
        cuentaId: parte.cuenta.id,
        nombre: parte.cuenta.nombre,
        tipo: parte.cuenta.tipo,
        esSistema: false,
        color: parte.cuenta.color,
        icono: parte.cuenta.icono,
        monto: parte.monto,
        notas: parte.notas,
        parte: parte.parte,
      },
      sobre: parte.sobre === null ? null : { sobreId: parte.sobre.id, nombre: parte.sobre.nombre },
    }));
  }
  const destinos = transaccion.cuentas.filter((linea) => (linea.tipo === 'gasto' || linea.tipo === 'persona') && linea.monto > 0n);
  const libres = sobresQueDieron(transaccion);
  return destinos.map((destino) => {
    const indice = libres.findIndex((linea) => negar(linea.monto) === destino.monto);
    const sobre = indice === -1 ? (destinos.length === 1 && libres.length === 1 ? (libres[0] ?? null) : null) : (libres[indice] ?? null);
    if (sobre !== null) {
      libres.splice(libres.indexOf(sobre), 1);
    }
    return { destino, sobre };
  });
}

function parteDe(par: ParEmparejado, indice: number): ParteDelMovimiento {
  const esPersona = par.destino.tipo === 'persona';
  const deSobre = par.sobre === null ? null : `Del sobre ${par.sobre.nombre}`;
  return {
    clave: `${par.destino.cuentaId}-${String(indice)}`,
    icono: par.destino.icono ?? (esPersona ? '🧑' : '🧾'),
    tono: tonoDe(par.destino.color),
    titulo: par.destino.nombre,
    detalle: esPersona ? ['Te lo debe', deSobre].filter((parte) => parte !== null).join(' · ') : (deSobre ?? 'Sin sobre'),
    monto: montoCorto(par.destino.monto),
  };
}

function nombreDeLinea(linea: LineaDeCuenta | undefined): string {
  return linea?.nombre ?? '—';
}

function datosDe(transaccion: TransaccionLeida): {
  readonly datos: DatoDelMovimiento[];
  readonly aclaracion: string | null;
} {
  const propias = lineasPropias(transaccion);
  const sale = propias.find((linea) => linea.monto < 0n);
  const entra = propias.find((linea) => linea.monto > 0n);
  const persona = transaccion.cuentas.find((linea) => linea.tipo === 'persona');
  const fuente = transaccion.cuentas.find((linea) => linea.tipo === 'ingreso');
  switch (transaccion.clase) {
    case 'transferencia':
      return {
        datos: [
          { etiqueta: 'De', valor: nombreDeLinea(sale) },
          { etiqueta: 'A', valor: nombreDeLinea(entra) },
        ],
        aclaracion: 'No cambia tus sobres.',
      };
    case 'ingreso':
      return {
        datos: [
          { etiqueta: 'Vino de', valor: nombreDeLinea(fuente) },
          { etiqueta: 'Entró a', valor: nombreDeLinea(entra) },
        ],
        aclaracion: null,
      };
    case 'prestamo':
    case 'pago_deuda':
      return {
        datos: [
          { etiqueta: 'Persona', valor: nombreDeLinea(persona) },
          { etiqueta: 'Salió de', valor: nombreDeLinea(sale) },
        ],
        aclaracion: null,
      };
    case 'cobro':
    case 'deuda':
      return {
        datos: [
          { etiqueta: 'Persona', valor: nombreDeLinea(persona) },
          { etiqueta: 'Entró a', valor: nombreDeLinea(entra) },
        ],
        aclaracion: null,
      };
    case 'gasto':
    case 'pago_dividido':
      return {
        datos: [{ etiqueta: 'Pagaste con', valor: nombreDeLinea(sale) }],
        aclaracion: null,
      };
    default:
      return {
        datos: propias.map((linea) => ({
          etiqueta: 'Cuenta',
          valor: linea.nombre,
        })),
        aclaracion: null,
      };
  }
}

function cifraDe(transaccion: TransaccionLeida): {
  readonly monto: Centavos;
  readonly entra: boolean;
  readonly neutra: boolean;
} {
  const propias = lineasPropias(transaccion);
  if (transaccion.clase === 'transferencia') {
    return {
      monto: absoluto(propias.find((linea) => linea.monto > 0n)?.monto ?? centavos(0n)),
      entra: false,
      neutra: true,
    };
  }
  const neto = centavos(propias.reduce<bigint>((suma, linea) => suma + linea.monto, 0n));
  return { monto: neto, entra: neto > 0n, neutra: false };
}

export function detalleDelMovimiento(transaccion: TransaccionLeida, periodoAbiertoId: string | null): DetalleDelMovimiento {
  const categoria = transaccion.cuentas.find((linea) => linea.tipo === 'gasto');
  const pares = transaccion.clase === 'gasto' || transaccion.clase === 'pago_dividido' ? partesEmparejadas(transaccion) : [];
  const unaSolaCategoria = pares.length === 1 && categoria !== undefined;
  const cifra = cifraDe(transaccion);
  const { datos, aclaracion } = datosDe(transaccion);
  const vigente = !transaccion.deshecha && transaccion.corregidaPorId === null && transaccion.periodoId === periodoAbiertoId;
  return {
    id: transaccion.id,
    icono: unaSolaCategoria ? (categoria.icono ?? iconoDeLaClase(transaccion.clase)) : iconoDeLaClase(transaccion.clase),
    tono: unaSolaCategoria ? tonoDe(categoria.color) : null,
    cifra: cifra.neutra ? montoCorto(cifra.monto) : montoConSigno(cifra.monto),
    entra: cifra.entra,
    titulo: transaccion.descripcion,
    etiqueta: `${nombreDeLaClase(transaccion.clase)} · ${fechaLarga(transaccion.fecha)}`,
    datos,
    partes: pares.map(parteDe),
    aclaracion,
    notas: transaccion.notas,
    deshecha: transaccion.deshecha,
    deshechaEn: transaccion.deshechaEn,
    corrigeId: transaccion.corrigeId,
    corregidaPorId: transaccion.corregidaPorId,
    sePuedeDeshacer: vigente && !SIN_DESHACER.has(transaccion.clase),
    sePuedeCorregir: vigente && CORREGIBLES.has(transaccion.clase),
  };
}

export type DetalleDeSobres = {
  readonly id: string;
  readonly titulo: string;
  readonly etiqueta: string;
  readonly cifra: string;
  readonly lineas: readonly ParteDelMovimiento[];
  readonly deshecha: boolean;
  readonly avisoDeDeshecho: string | null;
  readonly sePuedeDeshacer: boolean;
};

const GRUPOS_SIN_DESHACER = new Set(['cierre', 'cobertura']);

export function avisoDeDeshecho(deshecha: boolean, deshechaEn: string | null): string | null {
  if (!deshecha) {
    return null;
  }
  return deshechaEn === null ? 'Deshiciste este movimiento.' : `Lo deshiciste el ${fechaCorta(deshechaEn)}.`;
}

const TITULOS_DE_GRUPO: Readonly<Record<string, string>> = {
  asignacion: 'Metiste a un sobre',
  mover: 'Moviste entre sobres',
  tarjeta: 'Apartaste para la tarjeta',
  pago_tarjeta: 'Apartaste para la tarjeta',
  cierre: 'Al cerrar el periodo',
  cobertura: 'Cubriste un sobre en negativo',
};

export function detalleDeSobres(grupo: GrupoDeSobresLeido, periodoAbiertoId: string | null = null): DetalleDeSobres {
  const entregado = centavos(grupo.sobres.filter((linea) => linea.monto > 0n).reduce<bigint>((suma, linea) => suma + linea.monto, 0n));
  return {
    id: grupo.id,
    titulo: TITULOS_DE_GRUPO[grupo.clase] ?? 'Movimiento entre sobres',
    etiqueta: `Sobres · ${fechaLarga(grupo.fecha)}`,
    cifra: montoCorto(entregado),
    lineas: grupo.sobres.map((linea, indice) => ({
      clave: `${linea.sobreId}-${String(indice)}`,
      icono: linea.monto < 0n ? '↗️' : '↘️',
      tono: null,
      titulo: linea.tipo === 'por_repartir' ? NOMBRE_DE_POR_REPARTIR : linea.nombre,
      detalle: linea.monto < 0n ? 'Salió' : 'Entró',
      monto: montoConSigno(linea.monto),
    })),
    deshecha: grupo.deshecha,
    avisoDeDeshecho: avisoDeDeshecho(grupo.deshecha, grupo.deshechaEn),
    sePuedeDeshacer: !grupo.deshecha && grupo.periodoId === periodoAbiertoId && !GRUPOS_SIN_DESHACER.has(grupo.clase),
  };
}
