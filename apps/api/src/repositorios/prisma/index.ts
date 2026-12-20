import { randomUUID } from 'node:crypto';
import {
  CuentaConSaldo,
  CuentaDeSistema,
  CuentaNoEncontrada,
  SobreConSaldo,
  SobreDeSistema,
  SobreNoEncontrado,
  TieneMovimientos,
  DevolucionExcedeLoGastado,
  esColorDeCategoria,
  TransaccionConDevoluciones,
  centavos,
  HayUnPeriodoAbierto,
  HayUnPeriodoAnteriorAbierto,
  MovimientoEntreSobresYaDeshecho,
  type MovimientoPresupuestoBorrador,
  NombreDePagoDeTarjetaOcupado,
  NombreRepetido,
  PeriodoCerrado,
  PeriodoNoContiguo,
  PeriodosSeSolapan,
  PeriodoYaCerrado,
  type SobreAlCierre,
  TransaccionYaRevertida,
} from '@presupuestos/dominio';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import type { Cuenta, MovimientoDeSobreGuardado, OperacionNueva, Periodo, PeriodoConNombre, Repositorios } from '../index.js';
import { CUENTAS_DE_SISTEMA, type DefinicionDeCuentaDeSistema } from '../cuentas-de-sistema.js';
import { crearHistorialPrisma } from './historial.js';
import { aFecha, deFecha, esUuid } from './utilidades.js';

type Cliente = PrismaClient | Prisma.TransactionClient;

function esUnicoRepetido(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

function mencionaRestriccion(error: unknown, nombre: string): boolean {
  return error instanceof Error && `${error.message} ${JSON.stringify(error)}`.includes(nombre);
}

function esLlaveForanea(error: unknown): boolean {
  return (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') || mencionaRestriccion(error, '23503');
}

function traducirErrorDeEdicion(error: unknown): unknown {
  if (esUnicoRepetido(error) || mencionaRestriccion(error, 'nombre_activo_key')) {
    return new NombreRepetido();
  }
  if (mencionaRestriccion(error, 'P0109')) {
    return new CuentaConSaldo();
  }
  if (mencionaRestriccion(error, 'P0210')) {
    return new SobreConSaldo();
  }
  if (mencionaRestriccion(error, 'P0115')) {
    return new CuentaDeSistema();
  }
  if (mencionaRestriccion(error, 'P0213')) {
    return new SobreDeSistema();
  }
  if (esLlaveForanea(error)) {
    return new TieneMovimientos();
  }
  return error;
}

const CAMPOS_DE_PERIODO = { id: true, nombre: true, inicia: true, termina: true, cerradoEn: true } as const;
const CAMPOS_DE_SOBRE = { id: true, tipo: true, cuentaTarjetaId: true } as const;
const CAMPOS_DE_CUENTA = { id: true, tipo: true } as const;

interface FilaDePeriodo {
  id: string;
  nombre: string;
  inicia: Date;
  termina: Date;
  cerradoEn: Date | null;
}

function aPeriodo(fila: FilaDePeriodo): Periodo {
  return { id: fila.id, inicia: deFecha(fila.inicia), termina: deFecha(fila.termina), cerrado: fila.cerradoEn !== null };
}

function aPeriodoConNombre(fila: FilaDePeriodo): PeriodoConNombre {
  return { ...aPeriodo(fila), nombre: fila.nombre };
}

function filasDePresupuesto(
  usuarioId: string,
  periodoId: string,
  grupoId: string,
  fecha: string,
  movimientos: readonly MovimientoPresupuestoBorrador[],
  claveIdempotencia: string | null = null,
) {
  return movimientos.map((movimiento) => ({
    claveIdempotencia,
    usuarioId,
    periodoId,
    sobreId: movimiento.sobreId,
    grupoId,
    fecha: aFecha(fecha),
    montoCentavos: movimiento.monto,
    clase: movimiento.clase,
    parte: movimiento.parte ?? null,
  }));
}

async function saldosHasta(cliente: Cliente, usuarioId: string, iniciaLimite: Date): Promise<SobreAlCierre[]> {
  const sumas = await cliente.movimientoPresupuesto.groupBy({
    by: ['sobreId'],
    where: { usuarioId, periodo: { inicia: { lte: iniciaLimite } } },
    _sum: { montoCentavos: true },
  });
  const sobres = await cliente.sobre.findMany({
    where: { usuarioId, id: { in: sumas.map((suma) => suma.sobreId) } },
    select: { id: true, tipo: true },
  });
  const tipoPorSobre = new Map(sobres.map((sobre) => [sobre.id, sobre.tipo]));
  return sumas.flatMap((suma): SobreAlCierre[] => {
    const tipo = tipoPorSobre.get(suma.sobreId);
    return tipo === undefined ? [] : [{ sobreId: suma.sobreId, tipo, saldo: centavos(suma._sum.montoCentavos ?? 0n) }];
  });
}

const CAMPOS_DE_MOVIMIENTO_DE_SOBRE = {
  sobreId: true,
  periodoId: true,
  fecha: true,
  clase: true,
  montoCentavos: true,
  transaccionId: true,
  transaccion: { select: { descripcion: true, notas: true } },
} as const;

function aMovimientoDeSobre(fila: {
  sobreId: string;
  periodoId: string;
  fecha: Date;
  clase: MovimientoDeSobreGuardado['clase'];
  montoCentavos: bigint;
  transaccionId: string | null;
  transaccion: { descripcion: string; notas: string | null } | null;
}): MovimientoDeSobreGuardado {
  return {
    sobreId: fila.sobreId,
    periodoId: fila.periodoId,
    fecha: deFecha(fila.fecha),
    clase: fila.clase,
    monto: centavos(fila.montoCentavos),
    transaccionId: fila.transaccionId,
    descripcion: fila.transaccion?.descripcion ?? null,
    notas: fila.transaccion?.notas ?? null,
  };
}

async function asegurarCuentaDeSistema(
  cliente: Cliente,
  usuarioId: string,
  definicion: DefinicionDeCuentaDeSistema,
): Promise<Cuenta> {
  const donde = { usuarioId, tipo: definicion.tipo, esSistema: true, rolDeSistema: definicion.rol };
  const existe = await cliente.cuenta.findFirst({ where: donde, select: CAMPOS_DE_CUENTA });
  return existe ?? (await cliente.cuenta.create({ data: { ...donde, nombre: definicion.nombre }, select: CAMPOS_DE_CUENTA }));
}

async function guardarTransaccion(tx: Prisma.TransactionClient, operacion: OperacionNueva): Promise<string> {
  const transaccion = await tx.transaccion.create({
    data: {
      usuarioId: operacion.usuarioId,
      fecha: aFecha(operacion.fecha),
      descripcion: operacion.descripcion,
      notas: operacion.notas,
      clase: operacion.clase,
      claveIdempotencia: operacion.claveIdempotencia,
      periodoId: operacion.periodoId,
      revierteId: operacion.revierteId ?? null,
      relacionadaId: operacion.relacionadaId ?? null,
      corrigeId: operacion.clase === 'reversa' ? null : (operacion.corrige?.transaccionId ?? null),
    },
    select: { id: true },
  });
  await tx.movimiento.createMany({
    data: operacion.movimientos.map((movimiento) => ({
      usuarioId: operacion.usuarioId,
      transaccionId: transaccion.id,
      cuentaId: movimiento.cuentaId,
      montoCentavos: movimiento.monto,
      notas: movimiento.notas ?? null,
      parte: movimiento.parte ?? null,
    })),
  });
  await tx.movimientoPresupuesto.createMany({
    data: filasDePresupuesto(
      operacion.usuarioId,
      operacion.periodoId,
      transaccion.id,
      operacion.fecha,
      operacion.movimientosPresupuesto,
    ).map((fila) => ({ ...fila, transaccionId: transaccion.id })),
  });
  return transaccion.id;
}

async function prepararUsuario(prisma: PrismaClient, usuarioId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.perfil.upsert({ where: { id: usuarioId }, create: { id: usuarioId }, update: {} });
    for (const definicion of Object.values(CUENTAS_DE_SISTEMA)) {
      await asegurarCuentaDeSistema(tx, usuarioId, definicion);
    }
    const porRepartir = await tx.sobre.findFirst({ where: { usuarioId, tipo: 'por_repartir' }, select: { id: true } });
    if (porRepartir === null) {
      await tx.sobre.create({ data: { usuarioId, nombre: 'Por repartir', tipo: 'por_repartir' } });
    }
  });
}

export function crearClientePrisma(url: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

export function crearRepositoriosPrisma(prisma: PrismaClient): Repositorios {
  return {
    historial: crearHistorialPrisma(prisma),
    perfiles: {
      async diaDePago(usuarioId) {
        const perfil = await prisma.perfil.findUnique({ where: { id: usuarioId }, select: { diaDePago: true } });
        return perfil?.diaDePago ?? 1;
      },
      async hoy(usuarioId) {
        const filas = await prisma.$queryRaw<{ hoy: string }[]>`
          SELECT to_char((now() AT TIME ZONE zona_horaria)::date, 'YYYY-MM-DD') AS hoy FROM perfiles WHERE id = ${usuarioId}::uuid`;
        const fila = filas[0];
        if (fila === undefined) {
          throw new Error('El usuario no tiene perfil');
        }
        return fila.hoy;
      },
      async preparar(usuarioId) {
        try {
          await prepararUsuario(prisma, usuarioId);
        } catch (error) {
          if (!esUnicoRepetido(error)) {
            throw error;
          }
          await prepararUsuario(prisma, usuarioId);
        }
      },
    },
    cuentas: {
      async buscar(usuarioId, cuentaId) {
        if (!esUuid(cuentaId)) {
          return null;
        }
        return prisma.cuenta.findFirst({ where: { id: cuentaId, usuarioId, archivadaEn: null }, select: CAMPOS_DE_CUENTA });
      },
      async buscarDeSistema(usuarioId, buscada) {
        return asegurarCuentaDeSistema(prisma, usuarioId, CUENTAS_DE_SISTEMA[buscada]);
      },
      async crear(nueva) {
        try {
          return await prisma.$transaction(async (tx) => {
            const cuenta = await tx.cuenta.create({ data: nueva, select: CAMPOS_DE_CUENTA });
            if (nueva.tipo === 'tarjeta') {
              const ocupado = await tx.sobre.findFirst({
                where: {
                  usuarioId: nueva.usuarioId,
                  archivadoEn: null,
                  nombre: { equals: `Pago de ${nueva.nombre}`, mode: 'insensitive' },
                },
                select: { id: true },
              });
              if (ocupado !== null) {
                throw new NombreDePagoDeTarjetaOcupado();
              }
              await tx.sobre.create({
                data: {
                  usuarioId: nueva.usuarioId,
                  nombre: `Pago de ${nueva.nombre}`,
                  tipo: 'pago_tarjeta',
                  cuentaTarjetaId: cuenta.id,
                },
              });
            }
            return cuenta;
          });
        } catch (error) {
          if (esUnicoRepetido(error)) {
            throw new NombreRepetido();
          }
          throw error;
        }
      },
      async buscarOCrearPorNombre(usuarioId, tipo, nombre) {
        const existente = await prisma.cuenta.findFirst({
          where: { usuarioId, tipo, esSistema: false, archivadaEn: null, nombre: { equals: nombre, mode: 'insensitive' } },
          select: CAMPOS_DE_CUENTA,
        });
        if (existente !== null) {
          return existente;
        }
        try {
          return await prisma.cuenta.create({ data: { usuarioId, tipo, nombre }, select: CAMPOS_DE_CUENTA });
        } catch (error) {
          if (esUnicoRepetido(error)) {
            throw new NombreRepetido();
          }
          throw error;
        }
      },
      async listar(usuarioId, opciones = {}) {
        const [cuentas, sumas] = await Promise.all([
          prisma.cuenta.findMany({
            where: { usuarioId, esSistema: false, ...(opciones.incluirArchivados === true ? {} : { archivadaEn: null }) },
            select: {
              id: true,
              tipo: true,
              nombre: true,
              diaDeCorte: true,
              diaLimite: true,
              icono: true,
              esInversion: true,
              oculta: true,
              archivadaEn: true,
            },
            orderBy: { creadaEn: 'asc' },
          }),
          prisma.movimiento.groupBy({ by: ['cuentaId'], where: { usuarioId }, _sum: { montoCentavos: true } }),
        ]);
        const saldoPorCuenta = new Map(sumas.map((suma) => [suma.cuentaId, suma._sum.montoCentavos ?? 0n]));
        return cuentas.map(({ archivadaEn, ...cuenta }) => ({
          ...cuenta,
          archivada: archivadaEn !== null,
          saldo: centavos(saldoPorCuenta.get(cuenta.id) ?? 0n),
        }));
      },
      async buscarAunqueArchivada(usuarioId, cuentaId) {
        if (!esUuid(cuentaId)) {
          return null;
        }
        const fila = await prisma.cuenta.findFirst({
          where: { id: cuentaId, usuarioId },
          select: { id: true, tipo: true, esSistema: true, archivadaEn: true },
        });
        return fila === null
          ? null
          : { id: fila.id, tipo: fila.tipo, esSistema: fila.esSistema, archivada: fila.archivadaEn !== null };
      },
      async editar(usuarioId, cuentaId, cambios) {
        try {
          await prisma.$transaction(async (tx) => {
            const cuenta = await tx.cuenta.findFirst({
              where: { id: cuentaId, usuarioId },
              select: { tipo: true, nombre: true },
            });
            if (cuenta === null) {
              throw new CuentaNoEncontrada();
            }
            const archivadaEn = cambios.archivada === undefined ? undefined : cambios.archivada ? new Date() : null;
            await tx.cuenta.update({
              where: { id: cuentaId },
              data: {
                ...(cambios.nombre === undefined ? {} : { nombre: cambios.nombre }),
                ...(cambios.icono === undefined ? {} : { icono: cambios.icono }),
                ...(cambios.color === undefined ? {} : { color: cambios.color }),
                ...(cambios.oculta === undefined ? {} : { oculta: cambios.oculta }),
                ...(archivadaEn === undefined ? {} : { archivadaEn }),
              },
            });
            if (cuenta.tipo === 'tarjeta') {
              await tx.sobre.updateMany({
                where: { cuentaTarjetaId: cuentaId, usuarioId },
                data: {
                  ...(cambios.nombre === undefined ? {} : { nombre: `Pago de ${cambios.nombre}` }),
                  ...(archivadaEn === undefined ? {} : { archivadoEn: archivadaEn }),
                },
              });
            }
          });
        } catch (error) {
          throw traducirErrorDeEdicion(error);
        }
      },
      async eliminar(usuarioId, cuentaId) {
        try {
          await prisma.$transaction(async (tx) => {
            await tx.sobre.deleteMany({ where: { cuentaTarjetaId: cuentaId, usuarioId } });
            const borradas = await tx.cuenta.deleteMany({ where: { id: cuentaId, usuarioId } });
            if (borradas.count === 0) {
              throw new CuentaNoEncontrada();
            }
          });
        } catch (error) {
          throw traducirErrorDeEdicion(error);
        }
      },
      async cambiarDiasDeTarjeta(usuarioId, cuentaId, dias) {
        const cambiadas = esUuid(cuentaId)
          ? await prisma.cuenta.updateMany({ where: { id: cuentaId, usuarioId }, data: dias })
          : { count: 0 };
        if (cambiadas.count === 0) {
          throw new CuentaNoEncontrada();
        }
      },
      async movimientos(usuarioId, cuentaId) {
        if (!esUuid(cuentaId)) {
          return [];
        }
        const filas = await prisma.movimiento.findMany({
          where: { usuarioId, cuentaId },
          select: {
            transaccionId: true,
            montoCentavos: true,
            notas: true,
            transaccion: { select: { fecha: true, descripcion: true, notas: true, clase: true } },
          },
          orderBy: [{ transaccion: { fecha: 'desc' } }, { transaccion: { creadaEn: 'desc' } }],
        });
        return filas.map((fila) => ({
          transaccionId: fila.transaccionId,
          fecha: deFecha(fila.transaccion.fecha),
          descripcion: fila.transaccion.descripcion,
          notas: fila.transaccion.notas,
          notasDeLaParte: fila.notas,
          clase: fila.transaccion.clase,
          monto: centavos(fila.montoCentavos),
        }));
      },
      async movidoEnPeriodo(usuarioId, periodoId, tipos) {
        if (!esUuid(periodoId)) {
          return centavos(0n);
        }
        const suma = await prisma.movimiento.aggregate({
          where: { usuarioId, cuenta: { tipo: { in: [...tipos] } }, transaccion: { periodoId } },
          _sum: { montoCentavos: true },
        });
        return centavos(suma._sum.montoCentavos ?? 0n);
      },
      async movidoPorCuentaEnPeriodo(usuarioId, periodoId, tipos) {
        if (!esUuid(periodoId)) {
          return new Map();
        }
        const sumas = await prisma.movimiento.groupBy({
          by: ['cuentaId'],
          where: { usuarioId, cuenta: { tipo: { in: [...tipos] } }, transaccion: { periodoId } },
          _sum: { montoCentavos: true },
        });
        return new Map(sumas.map((suma) => [suma.cuentaId, centavos(suma._sum.montoCentavos ?? 0n)]));
      },
      async gastadoPorCategoria(usuarioId, periodoId) {
        if (!esUuid(periodoId)) {
          return [];
        }
        const [categorias, sumas] = await Promise.all([
          prisma.cuenta.findMany({
            where: { usuarioId, tipo: 'gasto' },
            select: { id: true, nombre: true, rolDeSistema: true, color: true, icono: true, archivadaEn: true },
          }),
          prisma.movimiento.groupBy({
            by: ['cuentaId'],
            where: { usuarioId, cuenta: { tipo: 'gasto' }, transaccion: { periodoId } },
            _sum: { montoCentavos: true },
          }),
        ]);
        const gastadoPorCuenta = new Map(sumas.map((suma) => [suma.cuentaId, suma._sum.montoCentavos ?? 0n]));
        return categorias.map((categoria) => ({
          id: categoria.id,
          nombre: categoria.nombre,
          sinCategoria: categoria.rolDeSistema === 'sin_categoria',
          color: categoria.color !== null && esColorDeCategoria(categoria.color) ? categoria.color : null,
          icono: categoria.icono,
          archivada: categoria.archivadaEn !== null,
          gastado: centavos(gastadoPorCuenta.get(categoria.id) ?? 0n),
        }));
      },
    },
    sobres: {
      async buscar(usuarioId, sobreId) {
        if (!esUuid(sobreId)) {
          return null;
        }
        return prisma.sobre.findFirst({ where: { id: sobreId, usuarioId, archivadoEn: null }, select: CAMPOS_DE_SOBRE });
      },
      async buscarPagoDeTarjeta(usuarioId, cuentaTarjetaId) {
        if (!esUuid(cuentaTarjetaId)) {
          return null;
        }
        return prisma.sobre.findFirst({ where: { usuarioId, tipo: 'pago_tarjeta', cuentaTarjetaId }, select: CAMPOS_DE_SOBRE });
      },
      async buscarPorRepartir(usuarioId) {
        const sobre = await prisma.sobre.findFirst({ where: { usuarioId, tipo: 'por_repartir' }, select: CAMPOS_DE_SOBRE });
        if (sobre === null) {
          throw new Error('Falta el sobre Por repartir');
        }
        return sobre;
      },
      async crear(nuevo) {
        try {
          return await prisma.sobre.create({
            data: {
              usuarioId: nuevo.usuarioId,
              nombre: nuevo.nombre,
              tipo: nuevo.tipo,
              montoObjetivoCentavos: nuevo.montoObjetivo,
              icono: nuevo.icono ?? null,
              descripcion: nuevo.descripcion ?? null,
            },
            select: CAMPOS_DE_SOBRE,
          });
        } catch (error) {
          if (esUnicoRepetido(error)) {
            throw new NombreRepetido();
          }
          throw error;
        }
      },
      async listar(usuarioId, opciones = {}) {
        const sobres = await prisma.sobre.findMany({
          where: { usuarioId, ...(opciones.incluirArchivados === true ? {} : { archivadoEn: null }) },
          select: { ...CAMPOS_DE_SOBRE, nombre: true, montoObjetivoCentavos: true, icono: true, descripcion: true, archivadoEn: true },
          orderBy: { creadoEn: 'asc' },
        });
        return sobres.map(({ montoObjetivoCentavos, archivadoEn, ...sobre }) => ({
          ...sobre,
          montoObjetivo: centavos(montoObjetivoCentavos),
          archivado: archivadoEn !== null,
        }));
      },
      async buscarAunqueArchivado(usuarioId, sobreId) {
        if (!esUuid(sobreId)) {
          return null;
        }
        const fila = await prisma.sobre.findFirst({
          where: { id: sobreId, usuarioId },
          select: { ...CAMPOS_DE_SOBRE, archivadoEn: true },
        });
        if (fila === null) {
          return null;
        }
        const { archivadoEn, ...sobre } = fila;
        return { ...sobre, archivado: archivadoEn !== null };
      },
      async editar(usuarioId, sobreId, cambios) {
        try {
          const editados = await prisma.sobre.updateMany({
            where: { id: sobreId, usuarioId },
            data: {
              ...(cambios.nombre === undefined ? {} : { nombre: cambios.nombre }),
              ...(cambios.montoObjetivo === undefined ? {} : { montoObjetivoCentavos: cambios.montoObjetivo }),
              ...(cambios.icono === undefined ? {} : { icono: cambios.icono }),
              ...(cambios.descripcion === undefined ? {} : { descripcion: cambios.descripcion }),
              ...(cambios.archivado === undefined ? {} : { archivadoEn: cambios.archivado ? new Date() : null }),
            },
          });
          if (editados.count === 0) {
            throw new SobreNoEncontrado();
          }
        } catch (error) {
          throw traducirErrorDeEdicion(error);
        }
      },
      async eliminar(usuarioId, sobreId) {
        try {
          const borrados = await prisma.sobre.deleteMany({ where: { id: sobreId, usuarioId } });
          if (borrados.count === 0) {
            throw new SobreNoEncontrado();
          }
        } catch (error) {
          throw traducirErrorDeEdicion(error);
        }
      },
    },
    periodos: {
      async buscar(usuarioId, periodoId) {
        if (!esUuid(periodoId)) {
          return null;
        }
        const fila = await prisma.periodo.findFirst({ where: { id: periodoId, usuarioId }, select: CAMPOS_DE_PERIODO });
        return fila === null ? null : aPeriodo(fila);
      },
      async buscarQueIncluye(usuarioId, fecha) {
        const dia = aFecha(fecha);
        const fila = await prisma.periodo.findFirst({
          where: { usuarioId, inicia: { lte: dia }, termina: { gte: dia } },
          select: CAMPOS_DE_PERIODO,
        });
        return fila === null ? null : aPeriodo(fila);
      },
      async buscarPrimeroAbiertoDespues(usuarioId, fecha) {
        const fila = await prisma.periodo.findFirst({
          where: { usuarioId, cerradoEn: null, inicia: { gt: aFecha(fecha) } },
          orderBy: { inicia: 'asc' },
          select: CAMPOS_DE_PERIODO,
        });
        return fila === null ? null : aPeriodo(fila);
      },
      async crear(nuevo) {
        try {
          const fila = await prisma.periodo.create({
            data: {
              usuarioId: nuevo.usuarioId,
              nombre: nuevo.nombre,
              inicia: aFecha(nuevo.inicia),
              termina: aFecha(nuevo.termina),
            },
            select: CAMPOS_DE_PERIODO,
          });
          return aPeriodo(fila);
        } catch (error) {
          if (mencionaRestriccion(error, 'periodos_sin_solapes')) {
            throw new PeriodosSeSolapan();
          }
          if (mencionaRestriccion(error, 'periodos_un_abierto_por_usuario')) {
            throw new HayUnPeriodoAbierto();
          }
          if (mencionaRestriccion(error, 'P0209')) {
            throw new PeriodoNoContiguo();
          }
          throw error;
        }
      },
      async listar(usuarioId) {
        const filas = await prisma.periodo.findMany({
          where: { usuarioId },
          orderBy: { inicia: 'asc' },
          select: CAMPOS_DE_PERIODO,
        });
        return filas.map(aPeriodoConNombre);
      },
      async cerrar(cierre) {
        if (!esUuid(cierre.periodoId)) {
          throw new PeriodoYaCerrado();
        }
        return prisma.$transaction(async (tx) => {
          const bloqueados = await tx.$queryRaw<{ id: string }[]>`
            SELECT id FROM periodos WHERE id = ${cierre.periodoId}::uuid AND usuario_id = ${cierre.usuarioId}::uuid FOR UPDATE`;
          const periodo = await tx.periodo.findFirst({
            where: { id: cierre.periodoId, usuarioId: cierre.usuarioId },
            select: CAMPOS_DE_PERIODO,
          });
          if (bloqueados.length === 0 || periodo === null || periodo.cerradoEn !== null) {
            throw new PeriodoYaCerrado();
          }
          const anteriorAbierto = await tx.periodo.findFirst({
            where: { usuarioId: cierre.usuarioId, cerradoEn: null, inicia: { lt: periodo.inicia } },
            select: { id: true },
          });
          if (anteriorAbierto !== null) {
            throw new HayUnPeriodoAnteriorAbierto();
          }
          const movimientos = cierre.calcularMovimientos(await saldosHasta(tx, cierre.usuarioId, periodo.inicia));
          await tx.movimientoPresupuesto.createMany({
            data: filasDePresupuesto(cierre.usuarioId, cierre.periodoId, randomUUID(), deFecha(periodo.termina), movimientos),
          });
          await tx.periodo.update({ where: { id: periodo.id }, data: { cerradoEn: new Date() } });
          const siguiente = await tx.periodo.create({
            data: {
              usuarioId: cierre.usuarioId,
              nombre: cierre.siguiente.nombre,
              inicia: aFecha(cierre.siguiente.inicia),
              termina: aFecha(cierre.siguiente.termina),
            },
            select: CAMPOS_DE_PERIODO,
          });
          return { movimientos: movimientos.length, siguiente: aPeriodo(siguiente) };
        });
      },
      async editar(usuarioId, periodoId, cambios) {
        try {
          await prisma.periodo.updateMany({
            where: { id: periodoId, usuarioId },
            data: {
              ...(cambios.nombre === undefined ? {} : { nombre: cambios.nombre }),
              ...(cambios.inicia === undefined ? {} : { inicia: aFecha(cambios.inicia) }),
              ...(cambios.termina === undefined ? {} : { termina: aFecha(cambios.termina) }),
            },
          });
        } catch (error) {
          if (mencionaRestriccion(error, 'periodos_sin_solapes')) {
            throw new PeriodosSeSolapan();
          }
          if (mencionaRestriccion(error, 'P0209')) {
            throw new PeriodoNoContiguo();
          }
          if (mencionaRestriccion(error, 'P0205')) {
            throw new PeriodoYaCerrado();
          }
          throw error;
        }
        return aPeriodoConNombre(
          await prisma.periodo.findFirstOrThrow({ where: { id: periodoId, usuarioId }, select: CAMPOS_DE_PERIODO }),
        );
      },
      async fechasDeMovimientos(usuarioId, periodoId, desde) {
        if (!esUuid(periodoId)) {
          return { primera: null, ultima: null };
        }
        const donde = { usuarioId, periodoId, fecha: { gte: aFecha(desde) } };
        const [deTransacciones, deSobres] = await Promise.all([
          prisma.transaccion.aggregate({ where: donde, _min: { fecha: true }, _max: { fecha: true } }),
          prisma.movimientoPresupuesto.aggregate({ where: donde, _min: { fecha: true }, _max: { fecha: true } }),
        ]);
        const fechas = (valores: readonly (Date | null)[]) =>
          valores.flatMap((valor) => (valor === null ? [] : [deFecha(valor)])).sort();
        const primeras = fechas([deTransacciones._min.fecha, deSobres._min.fecha]);
        const ultimas = fechas([deTransacciones._max.fecha, deSobres._max.fecha]);
        return { primera: primeras[0] ?? null, ultima: ultimas.at(-1) ?? null };
      },
    },
    operaciones: {
      async recientes(usuarioId, limite) {
        const filas = await prisma.transaccion.findMany({
          where: { usuarioId, clase: { not: 'reversa' }, revertidaPor: { is: null } },
          orderBy: [{ fecha: 'desc' }, { creadaEn: 'desc' }],
          take: limite,
          select: {
            id: true,
            fecha: true,
            descripcion: true,
            clase: true,
            movimientos: {
              select: {
                montoCentavos: true,
                cuenta: { select: { id: true, nombre: true, tipo: true, esSistema: true, color: true, icono: true } },
              },
            },
          },
        });
        return filas.map((fila) => ({
          transaccionId: fila.id,
          fecha: deFecha(fila.fecha),
          descripcion: fila.descripcion,
          clase: fila.clase,
          lineas: fila.movimientos.map((movimiento) => ({
            cuentaId: movimiento.cuenta.id,
            nombre: movimiento.cuenta.nombre,
            tipo: movimiento.cuenta.tipo,
            esSistema: movimiento.cuenta.esSistema,
            color: movimiento.cuenta.color,
            icono: movimiento.cuenta.icono,
            monto: centavos(movimiento.montoCentavos),
          })),
        }));
      },
      async buscarPorClave(usuarioId, claveIdempotencia) {
        const transaccion = await prisma.transaccion.findUnique({
          where: { usuarioId_claveIdempotencia: { usuarioId, claveIdempotencia } },
          select: { id: true, clase: true, fecha: true, periodoId: true, periodo: { select: { inicia: true } } },
        });
        if (transaccion === null) {
          return null;
        }
        return {
          transaccionId: transaccion.id,
          clase: transaccion.clase,
          periodoId: transaccion.periodoId,
          capturaTardia: transaccion.fecha < transaccion.periodo.inicia,
        };
      },
      async guardar(operacion) {
        try {
          return await prisma.$transaction(async (tx) => {
            if (operacion.corrige !== undefined) {
              await guardarTransaccion(tx, {
                ...operacion,
                descripcion: operacion.corrige.descripcion,
                notas: null,
                clase: 'reversa',
                claveIdempotencia: null,
                revierteId: operacion.corrige.transaccionId,
                movimientos: operacion.corrige.movimientos,
                movimientosPresupuesto: operacion.corrige.movimientosPresupuesto,
              });
            }
            return guardarTransaccion(tx, operacion);
          });
        } catch (error) {
          if (mencionaRestriccion(error, 'P0203')) {
            throw new PeriodoCerrado();
          }
          if (mencionaRestriccion(error, 'P0113')) {
            throw new DevolucionExcedeLoGastado();
          }
          if (mencionaRestriccion(error, 'P0114')) {
            throw new TransaccionConDevoluciones();
          }
          if (!esUnicoRepetido(error)) {
            throw error;
          }
          if (operacion.claveIdempotencia !== null) {
            const previa = await prisma.transaccion.findUnique({
              where: {
                usuarioId_claveIdempotencia: { usuarioId: operacion.usuarioId, claveIdempotencia: operacion.claveIdempotencia },
              },
              select: { id: true },
            });
            if (previa !== null) {
              return previa.id;
            }
          }
          if (operacion.revierteId !== undefined) {
            throw new TransaccionYaRevertida();
          }
          throw error;
        }
      },
      async leer(usuarioId, transaccionId) {
        if (!esUuid(transaccionId)) {
          return null;
        }
        const transaccion = await prisma.transaccion.findFirst({
          where: { id: transaccionId, usuarioId },
          select: {
            periodoId: true,
            descripcion: true,
            notas: true,
            clase: true,
            revertidaPor: { select: { id: true } },
            devoluciones: { where: { revertidaPor: null }, select: { id: true }, take: 1 },
            movimientos: { select: { cuentaId: true, montoCentavos: true } },
            movimientosPresupuesto: { select: { sobreId: true, montoCentavos: true, clase: true } },
          },
        });
        if (transaccion === null) {
          return null;
        }
        return {
          periodoId: transaccion.periodoId,
          descripcion: transaccion.descripcion,
          notas: transaccion.notas,
          clase: transaccion.clase,
          revertida: transaccion.revertidaPor !== null,
          conDevoluciones: transaccion.devoluciones.length > 0,
          movimientos: transaccion.movimientos.map((movimiento) => ({
            cuentaId: movimiento.cuentaId,
            monto: centavos(movimiento.montoCentavos),
          })),
          movimientosPresupuesto: transaccion.movimientosPresupuesto.map((movimiento) => ({
            sobreId: movimiento.sobreId,
            monto: centavos(movimiento.montoCentavos),
            clase: movimiento.clase,
          })),
        };
      },
      async loDevuelto(usuarioId, transaccionId) {
        if (!esUuid(transaccionId)) {
          return { movimientos: [], movimientosPresupuesto: [] };
        }
        const filas = await prisma.transaccion.findMany({
          where: { usuarioId, OR: [{ relacionadaId: transaccionId }, { revierte: { relacionadaId: transaccionId } }] },
          select: {
            movimientos: { select: { cuentaId: true, montoCentavos: true } },
            movimientosPresupuesto: { select: { sobreId: true, montoCentavos: true, clase: true } },
          },
        });
        return {
          movimientos: filas.flatMap((fila) =>
            fila.movimientos.map((movimiento) => ({ cuentaId: movimiento.cuentaId, monto: centavos(movimiento.montoCentavos) })),
          ),
          movimientosPresupuesto: filas.flatMap((fila) =>
            fila.movimientosPresupuesto.map((movimiento) => ({
              sobreId: movimiento.sobreId,
              monto: centavos(movimiento.montoCentavos),
              clase: movimiento.clase,
            })),
          ),
        };
      },
    },
    presupuesto: {
      async guardarMovimientos(nuevos) {
        const grupoPrevio = async (): Promise<string | null> => {
          if (nuevos.claveIdempotencia === null) {
            return null;
          }
          const fila = await prisma.movimientoPresupuesto.findFirst({
            where: { usuarioId: nuevos.usuarioId, claveIdempotencia: nuevos.claveIdempotencia },
            select: { grupoId: true },
          });
          return fila?.grupoId ?? null;
        };
        const previo = await grupoPrevio();
        if (previo !== null) {
          return previo;
        }
        const grupoId = randomUUID();
        try {
          await prisma.$transaction(async (tx) => {
            await tx.movimientoPresupuesto.createMany({
              data: filasDePresupuesto(
                nuevos.usuarioId,
                nuevos.periodoId,
                grupoId,
                nuevos.fecha,
                nuevos.movimientos,
                nuevos.claveIdempotencia,
              ),
            });
          });
        } catch (error) {
          const ganador = esUnicoRepetido(error) ? await grupoPrevio() : null;
          if (ganador === null) {
            throw error;
          }
          return ganador;
        }
        return grupoId;
      },
      async saldosHasta(usuarioId, periodoId) {
        if (!esUuid(periodoId)) {
          return [];
        }
        const limite = await prisma.periodo.findFirst({ where: { id: periodoId, usuarioId }, select: { inicia: true } });
        return limite === null ? [] : saldosHasta(prisma, usuarioId, limite.inicia);
      },
      async movimientosHasta(usuarioId, periodoId) {
        if (!esUuid(periodoId)) {
          return [];
        }
        const limite = await prisma.periodo.findFirst({ where: { id: periodoId, usuarioId }, select: { inicia: true } });
        if (limite === null) {
          return [];
        }
        const filas = await prisma.movimientoPresupuesto.findMany({
          where: { usuarioId, periodo: { inicia: { lte: limite.inicia } } },
          select: CAMPOS_DE_MOVIMIENTO_DE_SOBRE,
        });
        return filas.map(aMovimientoDeSobre);
      },
      async netoDeAhorroPorPeriodo(usuarioId) {
        const sumas = await prisma.movimientoPresupuesto.groupBy({
          by: ['periodoId'],
          where: { usuarioId, sobre: { tipo: 'ahorro' } },
          _sum: { montoCentavos: true },
        });
        return new Map(sumas.map((suma) => [suma.periodoId, suma._sum.montoCentavos ?? 0n]));
      },
      async revertirGrupo(reversa) {
        const grupoPrevio = async (): Promise<string | null> => {
          if (reversa.claveIdempotencia === null) {
            return null;
          }
          const fila = await prisma.movimientoPresupuesto.findFirst({
            where: { usuarioId: reversa.usuarioId, claveIdempotencia: reversa.claveIdempotencia },
            select: { grupoId: true },
          });
          return fila?.grupoId ?? null;
        };
        const previo = await grupoPrevio();
        if (previo !== null) {
          return previo;
        }
        const reversaGrupoId = randomUUID();
        try {
          await prisma.$transaction(async (tx) => {
            await tx.reversaDeGrupo.create({
              data: {
                grupoId: reversa.grupoId,
                reversaGrupoId,
                usuarioId: reversa.usuarioId,
                fecha: aFecha(reversa.fecha),
              },
            });
            await tx.movimientoPresupuesto.createMany({
              data: filasDePresupuesto(
                reversa.usuarioId,
                reversa.periodoId,
                reversaGrupoId,
                reversa.fecha,
                reversa.movimientos,
                reversa.claveIdempotencia,
              ),
            });
          });
        } catch (error) {
          const ganador = esUnicoRepetido(error) ? await grupoPrevio() : null;
          if (ganador !== null) {
            return ganador;
          }
          if (esUnicoRepetido(error) || mencionaRestriccion(error, 'P0215')) {
            throw new MovimientoEntreSobresYaDeshecho();
          }
          if (mencionaRestriccion(error, 'P0203')) {
            throw new PeriodoCerrado();
          }
          throw error;
        }
        return reversaGrupoId;
      },
      async saldoDeSobre(usuarioId, sobreId) {
        if (!esUuid(sobreId)) {
          return centavos(0n);
        }
        const suma = await prisma.movimientoPresupuesto.aggregate({
          where: { usuarioId, sobreId },
          _sum: { montoCentavos: true },
        });
        return centavos(suma._sum.montoCentavos ?? 0n);
      },
      async movimientosDeSobre(usuarioId, sobreId) {
        if (!esUuid(sobreId)) {
          return [];
        }
        const filas = await prisma.movimientoPresupuesto.findMany({
          where: { usuarioId, sobreId },
          select: CAMPOS_DE_MOVIMIENTO_DE_SOBRE,
          orderBy: [{ fecha: 'desc' }, { creadoEn: 'desc' }],
        });
        return filas.map(aMovimientoDeSobre);
      },
    },
  };
}
