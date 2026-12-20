import { type Centavos, centavos } from './dinero.js';
import { type LineaDeTransaccion, movimientoReciente } from './resumen.js';

export const LETRAS_CON_ACENTO = 'áàäâãéèëêíìïîóòöôõúùüûñç';
export const LETRAS_SIN_ACENTO = 'aaaaaeeeeiiiiooooouuuunc';

export function textoParaBuscar(texto: string): string {
  return texto.toLowerCase().replace(/[^\p{ASCII}]/gu, (letra) => {
    const posicion = LETRAS_CON_ACENTO.indexOf(letra);
    return posicion === -1 ? letra : LETRAS_SIN_ACENTO.charAt(posicion);
  });
}

export const TIPOS_DEL_HISTORIAL = ['gasto', 'ingreso', 'prestamo', 'entre_cuentas', 'sobres'] as const;
export type TipoDelHistorial = (typeof TIPOS_DEL_HISTORIAL)[number];

const CLASES_POR_TIPO: Readonly<Record<Exclude<TipoDelHistorial, 'sobres'>, readonly string[]>> = {
  gasto: ['gasto', 'pago_dividido', 'devolucion'],
  ingreso: ['ingreso'],
  prestamo: ['prestamo', 'cobro', 'deuda', 'pago_deuda'],
  entre_cuentas: ['transferencia'],
};

export interface AlcanceDelHistorial {
  readonly clases: readonly string[] | null;
  readonly conTransacciones: boolean;
  readonly conSobres: boolean;
}

export function alcanceDelHistorial(
  tipo: TipoDelHistorial | null,
  filtro: { readonly cuentaId: string | null },
): AlcanceDelHistorial {
  const sinGruposDeSobres = filtro.cuentaId !== null;
  if (tipo === null) {
    return { clases: null, conTransacciones: true, conSobres: !sinGruposDeSobres };
  }
  if (tipo === 'sobres') {
    return { clases: null, conTransacciones: false, conSobres: !sinGruposDeSobres };
  }
  return { clases: CLASES_POR_TIPO[tipo], conTransacciones: true, conSobres: false };
}

export interface LineaDeCuentaDelHistorial extends LineaDeTransaccion {
  readonly notas: string | null;
  readonly parte: number | null;
}

export interface LineaDeSobreDelHistorial {
  readonly sobreId: string;
  readonly nombre: string;
  readonly tipo: string;
  readonly monto: Centavos;
  readonly parte: number | null;
}

export interface TransaccionDelHistorial {
  readonly origen: 'transaccion';
  readonly id: string;
  readonly fecha: string;
  readonly descripcion: string;
  readonly notas: string | null;
  readonly clase: string;
  readonly periodoId: string;
  readonly deshecha: boolean;
  readonly deshechaEn: string | null;
  readonly revierteId: string | null;
  readonly relacionadaId: string | null;
  readonly corrigeId: string | null;
  readonly corregidaPorId: string | null;
  readonly cuentas: readonly LineaDeCuentaDelHistorial[];
  readonly sobres: readonly LineaDeSobreDelHistorial[];
}

export interface GrupoDeSobresDelHistorial {
  readonly origen: 'sobres';
  readonly id: string;
  readonly fecha: string;
  readonly clase: string;
  readonly periodoId: string;
  readonly deshecha: boolean;
  readonly deshechaEn: string | null;
  readonly sobres: readonly LineaDeSobreDelHistorial[];
}

export interface PerspectivaDelHistorial {
  readonly cuentaId: string | null;
  readonly sobreId: string | null;
}

interface SobreDeLaFila {
  readonly id: string;
  readonly nombre: string;
}

export interface FilaDeTransaccion {
  readonly origen: 'transaccion';
  readonly id: string;
  readonly fecha: string;
  readonly descripcion: string;
  readonly notas: string | null;
  readonly clase: string;
  readonly monto: Centavos;
  readonly cuenta: { readonly id: string; readonly nombre: string; readonly tipo: string } | null;
  readonly categoria: {
    readonly id: string;
    readonly nombre: string;
    readonly color: string | null;
    readonly icono: string | null;
  } | null;
  readonly sobres: readonly SobreDeLaFila[];
  readonly deshecha: boolean;
  readonly corrigeId: string | null;
  readonly corregidaPorId: string | null;
}

export interface FilaDeSobres {
  readonly origen: 'sobres';
  readonly id: string;
  readonly fecha: string;
  readonly clase: string;
  readonly monto: Centavos;
  readonly desde: SobreDeLaFila | null;
  readonly hacia: SobreDeLaFila | null;
  readonly deshecha: boolean;
}

export type FilaDelHistorial = FilaDeTransaccion | FilaDeSobres;

function suma(montos: readonly bigint[]): Centavos {
  return centavos(montos.reduce<bigint>((total, monto) => total + monto, 0n));
}

function sobreDeLaLinea(linea: LineaDeSobreDelHistorial | undefined): SobreDeLaFila | null {
  return linea === undefined ? null : { id: linea.sobreId, nombre: linea.nombre };
}

function sobresVisibles(lineas: readonly LineaDeSobreDelHistorial[]): SobreDeLaFila[] {
  const vistos = new Map<string, SobreDeLaFila>();
  for (const linea of lineas) {
    if (linea.tipo !== 'pago_tarjeta' && !vistos.has(linea.sobreId)) {
      vistos.set(linea.sobreId, { id: linea.sobreId, nombre: linea.nombre });
    }
  }
  return [...vistos.values()];
}

function filaDeTransaccion(entrada: TransaccionDelHistorial, perspectiva: PerspectivaDelHistorial): FilaDeTransaccion {
  const base = movimientoReciente({
    transaccionId: entrada.id,
    fecha: entrada.fecha,
    descripcion: entrada.descripcion,
    clase: entrada.clase,
    lineas: entrada.cuentas,
  });
  const monto =
    perspectiva.cuentaId !== null
      ? suma(entrada.cuentas.filter((linea) => linea.cuentaId === perspectiva.cuentaId).map((linea) => linea.monto))
      : perspectiva.sobreId !== null
        ? suma(entrada.sobres.filter((linea) => linea.sobreId === perspectiva.sobreId).map((linea) => linea.monto))
        : base.monto;
  return {
    origen: 'transaccion',
    id: entrada.id,
    fecha: entrada.fecha,
    descripcion: entrada.descripcion,
    notas: entrada.notas,
    clase: entrada.clase,
    monto,
    cuenta: base.cuenta,
    categoria: base.categoria,
    sobres: sobresVisibles(entrada.sobres),
    deshecha: entrada.deshecha,
    corrigeId: entrada.corrigeId,
    corregidaPorId: entrada.corregidaPorId,
  };
}

function filaDeSobres(entrada: GrupoDeSobresDelHistorial, perspectiva: PerspectivaDelHistorial): FilaDeSobres {
  const entregadas = entrada.sobres.filter((linea) => linea.monto > 0n);
  return {
    origen: 'sobres',
    id: entrada.id,
    fecha: entrada.fecha,
    clase: entrada.clase,
    monto:
      perspectiva.sobreId === null
        ? suma(entregadas.map((linea) => linea.monto))
        : suma(entrada.sobres.filter((linea) => linea.sobreId === perspectiva.sobreId).map((linea) => linea.monto)),
    desde: sobreDeLaLinea(entrada.sobres.find((linea) => linea.monto < 0n)),
    hacia: sobreDeLaLinea(entregadas[0]),
    deshecha: entrada.deshecha,
  };
}

export function filaDelHistorial(
  entrada: TransaccionDelHistorial | GrupoDeSobresDelHistorial,
  perspectiva: PerspectivaDelHistorial,
): FilaDelHistorial {
  return entrada.origen === 'transaccion' ? filaDeTransaccion(entrada, perspectiva) : filaDeSobres(entrada, perspectiva);
}

export interface ParteDeLaTransaccion {
  readonly parte: number;
  readonly cuenta: {
    readonly id: string;
    readonly nombre: string;
    readonly tipo: string;
    readonly color: string | null;
    readonly icono: string | null;
  };
  readonly sobre: { readonly id: string; readonly nombre: string } | null;
  readonly monto: Centavos;
  readonly notas: string | null;
}

export interface DetalleDeTransaccion extends TransaccionDelHistorial {
  readonly partes: readonly ParteDeLaTransaccion[];
}

export function partesDeLaTransaccion(entrada: TransaccionDelHistorial): ParteDeLaTransaccion[] {
  return entrada.cuentas
    .flatMap((linea) => (linea.parte === null ? [] : [{ ...linea, parte: linea.parte }]))
    .sort((a, b) => a.parte - b.parte)
    .map((linea) => {
      const sobre = entrada.sobres.find((deSobre) => deSobre.parte === linea.parte);
      return {
        parte: linea.parte,
        cuenta: { id: linea.cuentaId, nombre: linea.nombre, tipo: linea.tipo, color: linea.color, icono: linea.icono },
        sobre: sobre === undefined ? null : { id: sobre.sobreId, nombre: sobre.nombre },
        monto: linea.monto,
        notas: linea.notas,
      };
    });
}

export function detalleDeTransaccion(entrada: TransaccionDelHistorial): DetalleDeTransaccion {
  return { ...entrada, partes: partesDeLaTransaccion(entrada) };
}
