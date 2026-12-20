import {
  type GrupoDeSobresDelHistorial,
  type LineaDeCuentaDelHistorial,
  type LineaDeSobreDelHistorial,
  textoParaBuscar,
  type TransaccionDelHistorial,
} from '@presupuestos/dominio';
import type { CursorDelHistorial, EntradaDelHistorial, FiltroDelHistorial, RepositorioHistorial } from '../index.js';
import type { MovimientoPresupuestoGuardado, OperacionEnMemoria } from './index.js';

export interface CuentaVisible {
  readonly nombre: string;
  readonly tipo: string;
  readonly esSistema: boolean;
  readonly color: string | null;
  readonly icono: string | null;
}

export interface SobreVisible {
  readonly nombre: string;
  readonly tipo: string;
}

export interface FuentesDelHistorial {
  readonly guardadas: readonly OperacionEnMemoria[];
  readonly presupuesto: readonly MovimientoPresupuestoGuardado[];
  readonly creadoEn: ReadonlyMap<string, string>;
  readonly reversasDeGrupo: ReadonlyMap<string, { readonly reversaGrupoId: string; readonly fecha: string }>;
  readonly cuenta: (cuentaId: string) => CuentaVisible | undefined;
  readonly sobre: (sobreId: string) => SobreVisible | undefined;
}

const CLASES_DE_GRUPO: ReadonlySet<string> = new Set(['asignacion', 'mover']);

function antesQue(a: CursorDelHistorial, b: CursorDelHistorial): number {
  return b.fecha.localeCompare(a.fecha) || b.creada.localeCompare(a.creada) || b.id.localeCompare(a.id);
}

function lineasDeSobres(
  fuentes: FuentesDelHistorial,
  lineas: readonly MovimientoPresupuestoGuardado[],
): LineaDeSobreDelHistorial[] {
  return lineas.flatMap((linea) => {
    const sobre = fuentes.sobre(linea.sobreId);
    return sobre === undefined
      ? []
      : [{ sobreId: linea.sobreId, nombre: sobre.nombre, tipo: sobre.tipo, monto: linea.monto, parte: linea.parte ?? null }];
  });
}

function aTransaccion(fuentes: FuentesDelHistorial, operacion: OperacionEnMemoria): TransaccionDelHistorial {
  return {
    origen: 'transaccion',
    id: operacion.transaccionId,
    fecha: operacion.fecha,
    descripcion: operacion.descripcion,
    notas: operacion.notas,
    clase: operacion.clase,
    periodoId: operacion.periodoId,
    deshecha: fuentes.guardadas.some((guardada) => guardada.revierteId === operacion.transaccionId),
    deshechaEn: fuentes.guardadas.find((guardada) => guardada.revierteId === operacion.transaccionId)?.fecha ?? null,
    revierteId: operacion.revierteId ?? null,
    relacionadaId: operacion.relacionadaId ?? null,
    corrigeId: operacion.corrige?.transaccionId ?? null,
    corregidaPorId:
      fuentes.guardadas.find((guardada) => guardada.corrige?.transaccionId === operacion.transaccionId)?.transaccionId ?? null,
    cuentas: operacion.movimientos.flatMap((movimiento): LineaDeCuentaDelHistorial[] => {
      const cuenta = fuentes.cuenta(movimiento.cuentaId);
      return cuenta === undefined
        ? []
        : [
            {
              cuentaId: movimiento.cuentaId,
              ...cuenta,
              monto: movimiento.monto,
              notas: movimiento.notas ?? null,
              parte: movimiento.parte ?? null,
            },
          ];
    }),
    sobres: lineasDeSobres(
      fuentes,
      fuentes.presupuesto.filter((linea) => linea.transaccionId === operacion.transaccionId),
    ),
  };
}

function grupos(fuentes: FuentesDelHistorial, usuarioId: string): GrupoDeSobresDelHistorial[] {
  const porGrupo = new Map<string, MovimientoPresupuestoGuardado[]>();
  for (const linea of fuentes.presupuesto) {
    if (linea.usuarioId === usuarioId && linea.transaccionId === null && CLASES_DE_GRUPO.has(linea.clase)) {
      porGrupo.set(linea.grupoId, [...(porGrupo.get(linea.grupoId) ?? []), linea]);
    }
  }
  return [...porGrupo.values()].flatMap((lineas) => {
    const primera = lineas[0];
    return primera === undefined
      ? []
      : [
          {
            origen: 'sobres' as const,
            id: primera.grupoId,
            fecha: primera.fecha,
            clase: primera.clase,
            periodoId: primera.periodoId,
            deshecha: fuentes.reversasDeGrupo.has(primera.grupoId),
            deshechaEn: fuentes.reversasDeGrupo.get(primera.grupoId)?.fecha ?? null,
            sobres: lineasDeSobres(fuentes, lineas),
          },
        ];
  });
}

function contiene(textos: readonly (string | null)[], buscar: string): boolean {
  return textos.some((texto) => texto !== null && textoParaBuscar(texto).includes(buscar));
}

function pasaElFiltro(entrada: TransaccionDelHistorial | GrupoDeSobresDelHistorial, filtro: FiltroDelHistorial): boolean {
  if (filtro.periodoId !== null && entrada.periodoId !== filtro.periodoId) {
    return false;
  }
  if (filtro.sobreId !== null && !entrada.sobres.some((linea) => linea.sobreId === filtro.sobreId)) {
    return false;
  }
  const nombresDeSobres = entrada.sobres.map((linea) => linea.nombre);
  if (entrada.origen === 'sobres') {
    return filtro.buscar === null || contiene(nombresDeSobres, filtro.buscar);
  }
  if (filtro.clases !== null && !filtro.clases.includes(entrada.clase)) {
    return false;
  }
  if (filtro.cuentaId !== null && !entrada.cuentas.some((linea) => linea.cuentaId === filtro.cuentaId)) {
    return false;
  }
  return (
    filtro.buscar === null ||
    contiene(
      [
        entrada.descripcion,
        entrada.notas,
        ...entrada.cuentas.flatMap((linea) => [linea.nombre, linea.notas]),
        ...nombresDeSobres,
      ],
      filtro.buscar,
    )
  );
}

export function crearHistorialEnMemoria(fuentes: FuentesDelHistorial): RepositorioHistorial {
  const creada = (id: string): string => fuentes.creadoEn.get(id) ?? '';
  return {
    pagina: (usuarioId, filtro, limite) => {
      const transacciones = filtro.conTransacciones
        ? fuentes.guardadas
            .filter((operacion) => operacion.usuarioId === usuarioId && operacion.clase !== 'reversa')
            .map((operacion) => aTransaccion(fuentes, operacion))
        : [];
      const reversas = new Set([...fuentes.reversasDeGrupo.values()].map((reversa) => reversa.reversaGrupoId));
      const deSobres = filtro.conSobres ? grupos(fuentes, usuarioId).filter((grupo) => !reversas.has(grupo.id)) : [];
      const cursor = filtro.antesDe;
      return Promise.resolve(
        [...transacciones, ...deSobres]
          .filter((entrada) => pasaElFiltro(entrada, filtro))
          .map((entrada): EntradaDelHistorial => ({ ...entrada, creada: creada(entrada.id) }))
          .filter((entrada) => cursor === null || antesQue(cursor, entrada) < 0)
          .sort(antesQue)
          .slice(0, limite),
      );
    },
    transaccion: (usuarioId, transaccionId) => {
      const operacion = fuentes.guardadas.find(
        (guardada) => guardada.usuarioId === usuarioId && guardada.transaccionId === transaccionId,
      );
      return Promise.resolve(operacion === undefined ? null : aTransaccion(fuentes, operacion));
    },
    grupoDeSobres: (usuarioId, grupoId) =>
      Promise.resolve(grupos(fuentes, usuarioId).find((grupo) => grupo.id === grupoId) ?? null),
  };
}
