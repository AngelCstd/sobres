import {
  type GrupoDeSobresDelHistorial,
  LETRAS_CON_ACENTO,
  LETRAS_SIN_ACENTO,
  centavos,
  type TransaccionDelHistorial,
} from '@presupuestos/dominio';
import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import type { CursorDelHistorial, EntradaDelHistorial, FiltroDelHistorial, RepositorioHistorial } from '../index.js';
import { deFecha, esUuid } from './utilidades.js';

interface LlaveDeFila {
  readonly id: string;
  readonly fecha: string;
  readonly creada: string;
}

const FORMATO_DE_CREADA = 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"';

const CLASES_DE_GRUPO = ['asignacion', 'mover'] as const;

const CAMPOS_DE_TRANSACCION = {
  id: true,
  fecha: true,
  descripcion: true,
  notas: true,
  clase: true,
  periodoId: true,
  revierteId: true,
  relacionadaId: true,
  revertidaPor: { select: { id: true, fecha: true } },
  corrigeId: true,
  corregidaPor: { select: { id: true } },
  movimientos: {
    select: {
      montoCentavos: true,
      notas: true,
      parte: true,
      cuenta: { select: { id: true, nombre: true, tipo: true, esSistema: true, color: true, icono: true } },
    },
  },
  movimientosPresupuesto: {
    select: { montoCentavos: true, parte: true, sobre: { select: { id: true, nombre: true, tipo: true } } },
  },
} satisfies Prisma.TransaccionSelect;

type TransaccionLeida = Prisma.TransaccionGetPayload<{ select: typeof CAMPOS_DE_TRANSACCION }>;

const CAMPOS_DE_LINEA_DE_GRUPO = {
  grupoId: true,
  fecha: true,
  clase: true,
  periodoId: true,
  montoCentavos: true,
  sobre: { select: { id: true, nombre: true, tipo: true } },
} satisfies Prisma.MovimientoPresupuestoSelect;

type LineaDeGrupoLeida = Prisma.MovimientoPresupuestoGetPayload<{ select: typeof CAMPOS_DE_LINEA_DE_GRUPO }>;

function patronDeBusqueda(buscar: string): string {
  return `%${buscar.replace(/[\\%_]/g, (letra) => `\\${letra}`)}%`;
}

function plegado(columna: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`translate(lower(${columna}), ${LETRAS_CON_ACENTO}, ${LETRAS_SIN_ACENTO})`;
}

function aTransaccion(fila: TransaccionLeida): TransaccionDelHistorial {
  return {
    origen: 'transaccion',
    id: fila.id,
    fecha: deFecha(fila.fecha),
    descripcion: fila.descripcion,
    notas: fila.notas,
    clase: fila.clase,
    periodoId: fila.periodoId,
    deshecha: fila.revertidaPor !== null,
    deshechaEn: fila.revertidaPor === null ? null : deFecha(fila.revertidaPor.fecha),
    revierteId: fila.revierteId,
    relacionadaId: fila.relacionadaId,
    corrigeId: fila.corrigeId,
    corregidaPorId: fila.corregidaPor?.id ?? null,
    cuentas: fila.movimientos.map((movimiento) => ({
      cuentaId: movimiento.cuenta.id,
      nombre: movimiento.cuenta.nombre,
      tipo: movimiento.cuenta.tipo,
      esSistema: movimiento.cuenta.esSistema,
      color: movimiento.cuenta.color,
      icono: movimiento.cuenta.icono,
      monto: centavos(movimiento.montoCentavos),
      notas: movimiento.notas,
      parte: movimiento.parte,
    })),
    sobres: fila.movimientosPresupuesto.map((linea) => ({
      sobreId: linea.sobre.id,
      nombre: linea.sobre.nombre,
      tipo: linea.sobre.tipo,
      monto: centavos(linea.montoCentavos),
      parte: linea.parte,
    })),
  };
}

function aGrupo(lineas: readonly LineaDeGrupoLeida[], deshechaEn: string | null): GrupoDeSobresDelHistorial | null {
  const primera = lineas[0];
  if (primera === undefined) {
    return null;
  }
  return {
    origen: 'sobres',
    id: primera.grupoId,
    fecha: deFecha(primera.fecha),
    clase: primera.clase,
    periodoId: primera.periodoId,
    deshecha: deshechaEn !== null,
    deshechaEn,
    sobres: lineas.map((linea) => ({
      sobreId: linea.sobre.id,
      nombre: linea.sobre.nombre,
      tipo: linea.sobre.tipo,
      monto: centavos(linea.montoCentavos),
      parte: null,
    })),
  };
}

function antesQue(a: LlaveDeFila, b: LlaveDeFila): number {
  return b.fecha.localeCompare(a.fecha) || b.creada.localeCompare(a.creada) || b.id.localeCompare(a.id);
}

function filtroValido(filtro: FiltroDelHistorial): boolean {
  const ids = [filtro.periodoId, filtro.cuentaId, filtro.sobreId, filtro.antesDe?.id ?? null];
  return ids.every((valor) => valor === null || esUuid(valor));
}

function condicionDeCursor(columnas: Prisma.Sql, cursor: CursorDelHistorial | null): Prisma.Sql {
  return cursor === null
    ? Prisma.sql`true`
    : Prisma.sql`(${columnas}) < (${cursor.fecha}::date, ${cursor.creada}::timestamptz, ${cursor.id}::uuid)`;
}

async function llavesDeTransacciones(
  prisma: PrismaClient,
  usuarioId: string,
  filtro: FiltroDelHistorial,
  limite: number,
): Promise<LlaveDeFila[]> {
  const patron = filtro.buscar === null ? null : patronDeBusqueda(filtro.buscar);
  const busqueda =
    patron === null
      ? Prisma.sql`true`
      : Prisma.sql`(
          ${plegado(Prisma.sql`t.descripcion || ' ' || coalesce(t.notas, '')`)} LIKE ${patron}
          OR EXISTS (
            SELECT 1 FROM movimientos m JOIN cuentas c ON c.id = m.cuenta_id
            WHERE m.transaccion_id = t.id
              AND ${plegado(Prisma.sql`c.nombre || ' ' || coalesce(m.notas, '')`)} LIKE ${patron}
          )
          OR EXISTS (
            SELECT 1 FROM movimientos_presupuesto mp JOIN sobres s ON s.id = mp.sobre_id
            WHERE mp.transaccion_id = t.id AND ${plegado(Prisma.sql`s.nombre`)} LIKE ${patron}
          )
        )`;
  return prisma.$queryRaw<LlaveDeFila[]>`
    SELECT t.id::text AS id,
           to_char(t.fecha, 'YYYY-MM-DD') AS fecha,
           to_char(t.creada_en AT TIME ZONE 'UTC', ${FORMATO_DE_CREADA}) AS creada
    FROM transacciones t
    WHERE t.usuario_id = ${usuarioId}::uuid
      AND t.clase <> 'reversa'
      AND (${filtro.clases === null ? null : [...filtro.clases]}::text[] IS NULL OR t.clase::text = ANY(${filtro.clases === null ? null : [...filtro.clases]}::text[]))
      AND (${filtro.periodoId}::uuid IS NULL OR t.periodo_id = ${filtro.periodoId}::uuid)
      AND (${filtro.cuentaId}::uuid IS NULL OR EXISTS (
        SELECT 1 FROM movimientos m WHERE m.transaccion_id = t.id AND m.cuenta_id = ${filtro.cuentaId}::uuid))
      AND (${filtro.sobreId}::uuid IS NULL OR EXISTS (
        SELECT 1 FROM movimientos_presupuesto mp WHERE mp.transaccion_id = t.id AND mp.sobre_id = ${filtro.sobreId}::uuid))
      AND ${busqueda}
      AND ${condicionDeCursor(Prisma.sql`t.fecha, t.creada_en, t.id`, filtro.antesDe)}
    ORDER BY t.fecha DESC, t.creada_en DESC, t.id DESC
    LIMIT ${limite}`;
}

async function llavesDeGrupos(
  prisma: PrismaClient,
  usuarioId: string,
  filtro: FiltroDelHistorial,
  limite: number,
): Promise<LlaveDeFila[]> {
  const patron = filtro.buscar === null ? null : patronDeBusqueda(filtro.buscar);
  const busqueda =
    patron === null
      ? Prisma.sql`true`
      : Prisma.sql`bool_or(${plegado(Prisma.sql`s.nombre || ' ' || coalesce(mp.nota, '')`)} LIKE ${patron})`;
  return prisma.$queryRaw<LlaveDeFila[]>`
    SELECT mp.grupo_id::text AS id,
           to_char(mp.fecha, 'YYYY-MM-DD') AS fecha,
           to_char(min(mp.creado_en) AT TIME ZONE 'UTC', ${FORMATO_DE_CREADA}) AS creada
    FROM movimientos_presupuesto mp JOIN sobres s ON s.id = mp.sobre_id
    WHERE mp.usuario_id = ${usuarioId}::uuid
      AND mp.transaccion_id IS NULL
      AND mp.clase::text = ANY(${[...CLASES_DE_GRUPO]}::text[])
      AND NOT EXISTS (SELECT 1 FROM reversas_de_grupo r WHERE r.reversa_grupo_id = mp.grupo_id)
      AND (${filtro.periodoId}::uuid IS NULL OR mp.periodo_id = ${filtro.periodoId}::uuid)
    GROUP BY mp.grupo_id, mp.fecha
    HAVING (${filtro.sobreId}::uuid IS NULL OR bool_or(mp.sobre_id = ${filtro.sobreId}::uuid))
      AND ${busqueda}
      AND ${condicionDeCursor(Prisma.sql`mp.fecha, min(mp.creado_en), mp.grupo_id`, filtro.antesDe)}
    ORDER BY mp.fecha DESC, min(mp.creado_en) DESC, mp.grupo_id DESC
    LIMIT ${limite}`;
}

async function transaccionesPorId(prisma: PrismaClient, usuarioId: string, ids: readonly string[]) {
  if (ids.length === 0) {
    return new Map<string, TransaccionDelHistorial>();
  }
  const filas = await prisma.transaccion.findMany({ where: { usuarioId, id: { in: [...ids] } }, select: CAMPOS_DE_TRANSACCION });
  return new Map(filas.map((fila) => [fila.id, aTransaccion(fila)]));
}

async function gruposPorId(prisma: PrismaClient, usuarioId: string, ids: readonly string[]) {
  if (ids.length === 0) {
    return new Map<string, GrupoDeSobresDelHistorial>();
  }
  const [lineas, reversas] = await Promise.all([
    prisma.movimientoPresupuesto.findMany({
      where: { usuarioId, grupoId: { in: [...ids] }, transaccionId: null, clase: { in: [...CLASES_DE_GRUPO] } },
      select: CAMPOS_DE_LINEA_DE_GRUPO,
      orderBy: [{ creadoEn: 'asc' }, { id: 'asc' }],
    }),
    prisma.reversaDeGrupo.findMany({ where: { usuarioId, grupoId: { in: [...ids] } }, select: { grupoId: true, fecha: true } }),
  ]);
  const deshechos = new Map(reversas.map((reversa) => [reversa.grupoId, deFecha(reversa.fecha)]));
  return new Map(
    ids.flatMap((grupoId) => {
      const grupo = aGrupo(
        lineas.filter((linea) => linea.grupoId === grupoId),
        deshechos.get(grupoId) ?? null,
      );
      return grupo === null ? [] : [[grupoId, grupo] as const];
    }),
  );
}

export function crearHistorialPrisma(prisma: PrismaClient): RepositorioHistorial {
  return {
    async pagina(usuarioId, filtro, limite) {
      if (!filtroValido(filtro)) {
        return [];
      }
      const [deTransacciones, deGrupos] = await Promise.all([
        filtro.conTransacciones ? llavesDeTransacciones(prisma, usuarioId, filtro, limite) : Promise.resolve([]),
        filtro.conSobres ? llavesDeGrupos(prisma, usuarioId, filtro, limite) : Promise.resolve([]),
      ]);
      const llaves = [
        ...deTransacciones.map((llave) => ({ ...llave, origen: 'transaccion' as const })),
        ...deGrupos.map((llave) => ({ ...llave, origen: 'sobres' as const })),
      ]
        .sort(antesQue)
        .slice(0, limite);
      const [transacciones, grupos] = await Promise.all([
        transaccionesPorId(
          prisma,
          usuarioId,
          llaves.filter((llave) => llave.origen === 'transaccion').map((llave) => llave.id),
        ),
        gruposPorId(
          prisma,
          usuarioId,
          llaves.filter((llave) => llave.origen === 'sobres').map((llave) => llave.id),
        ),
      ]);
      return llaves.flatMap((llave): EntradaDelHistorial[] => {
        const entrada = llave.origen === 'transaccion' ? transacciones.get(llave.id) : grupos.get(llave.id);
        return entrada === undefined ? [] : [{ ...entrada, creada: llave.creada }];
      });
    },
    async transaccion(usuarioId, transaccionId) {
      if (!esUuid(transaccionId)) {
        return null;
      }
      const fila = await prisma.transaccion.findFirst({
        where: { usuarioId, id: transaccionId },
        select: CAMPOS_DE_TRANSACCION,
      });
      return fila === null ? null : aTransaccion(fila);
    },
    async grupoDeSobres(usuarioId, grupoId) {
      if (!esUuid(grupoId)) {
        return null;
      }
      return (await gruposPorId(prisma, usuarioId, [grupoId])).get(grupoId) ?? null;
    },
  };
}
