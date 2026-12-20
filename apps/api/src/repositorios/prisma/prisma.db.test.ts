import { randomUUID } from 'node:crypto';
import { urlDirecta } from '../../db/conexion-de-pruebas.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { describe, expect, it } from 'vitest';
import { FECHAS_DEL_ESCENARIO, probarContratoDeRepositorios } from '../contrato/contrato.js';
import { crearClientePrisma, crearRepositoriosPrisma } from './index.js';

async function crearUsuario(prisma: PrismaClient): Promise<string> {
  const id = randomUUID();
  await prisma.$executeRaw`INSERT INTO auth.users (id) VALUES (${id}::uuid)`;
  await prisma.perfil.create({ data: { id } });
  return id;
}

async function crearCuenta(prisma: PrismaClient, usuarioId: string, nombre: string, tipo: 'efectivo' | 'tarjeta' | 'gasto') {
  const cuenta = await prisma.cuenta.create({
    data: { usuarioId, nombre, tipo, esSistema: tipo === 'gasto' },
    select: { id: true },
  });
  return cuenta.id;
}

async function crearSobre(
  prisma: PrismaClient,
  usuarioId: string,
  nombre: string,
  tipo: 'gasto' | 'por_repartir' | 'pago_tarjeta',
  cuentaTarjetaId: string | null = null,
) {
  const sobre = await prisma.sobre.create({ data: { usuarioId, nombre, tipo, cuentaTarjetaId }, select: { id: true } });
  return sobre.id;
}

async function crearPeriodo(
  prisma: PrismaClient,
  usuarioId: string,
  fechas: { inicia: string; termina: string },
  cerrado: boolean,
) {
  const periodo = await prisma.periodo.create({
    data: {
      usuarioId,
      nombre: fechas.inicia,
      inicia: new Date(`${fechas.inicia}T00:00:00Z`),
      termina: new Date(`${fechas.termina}T00:00:00Z`),
      cerradoEn: cerrado ? new Date() : null,
    },
    select: { id: true },
  });
  return periodo.id;
}

probarContratoDeRepositorios('Prisma contra la base de pruebas', async () => {
  const prisma = crearClientePrisma(urlDirecta());
  const yo = await crearUsuario(prisma);
  const otro = await crearUsuario(prisma);
  const sinPreparar = randomUUID();
  await prisma.$executeRaw`INSERT INTO auth.users (id) VALUES (${sinPreparar}::uuid)`;
  const tarjeta = await crearCuenta(prisma, yo, 'Tarjeta', 'tarjeta');

  return {
    repos: crearRepositoriosPrisma(prisma),
    usuarioId: yo,
    otroUsuarioId: otro,
    usuarioSinPreparar: sinPreparar,
    ids: {
      debito: await crearCuenta(prisma, yo, 'Débito', 'efectivo'),
      tarjeta,
      gastos: await crearCuenta(prisma, yo, 'Gastos', 'gasto'),
      comida: await crearSobre(prisma, yo, 'Comida', 'gasto'),
      porRepartir: await crearSobre(prisma, yo, 'Por repartir', 'por_repartir'),
      pagoTarjeta: await crearSobre(prisma, yo, 'Pago de tarjeta', 'pago_tarjeta', tarjeta),
      periodoCerrado: await crearPeriodo(prisma, yo, FECHAS_DEL_ESCENARIO.periodoCerrado, true),
      periodoAbierto: await crearPeriodo(prisma, yo, FECHAS_DEL_ESCENARIO.periodoAbierto, false),
      periodoAjeno: await crearPeriodo(prisma, otro, FECHAS_DEL_ESCENARIO.periodoAbierto, false),
      debitoAjeno: await crearCuenta(prisma, otro, 'Débito', 'efectivo'),
      comidaAjena: await crearSobre(prisma, otro, 'Comida', 'gasto'),
    },
    cerrar: () => prisma.$disconnect(),
  };
});

describe('perfiles en Prisma', () => {
  it('hoy es la fecha actual en la zona horaria del perfil, no en UTC', async () => {
    const prisma = crearClientePrisma(urlDirecta());
    try {
      const id = await crearUsuario(prisma);
      await prisma.perfil.update({ where: { id }, data: { zonaHoraria: 'Pacific/Kiritimati' } });
      const esperado = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Kiritimati' }).format(new Date());

      expect(await crearRepositoriosPrisma(prisma).perfiles.hoy(id)).toBe(esperado);
    } finally {
      await prisma.$disconnect();
    }
  });
});
