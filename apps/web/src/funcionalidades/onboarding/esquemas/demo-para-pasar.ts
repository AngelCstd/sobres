import { COLORES_DE_CATEGORIA } from '@presupuestos/dominio/categorias';
import { z } from 'zod';

const centavosConSigno = z.string().regex(/^-?\d+$/);
const centavosPositivos = z.string().regex(/^\d+$/);
const id = z.string().min(1).max(80);
const texto = z.string().max(2000);

const parte = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('gasto'), monto: centavosPositivos, sobreId: id, categoriaId: id.nullable(), nota: texto }),
  z.object({ tipo: z.literal('prestamo'), monto: centavosPositivos, sobreId: id, personaId: id, nota: texto }),
]);

export const esquemaDeDemoParaPasar = z.object({
  periodo: z.object({ nombre: z.string().min(1).max(80), inicia: z.iso.date(), termina: z.iso.date() }),
  cuentas: z.array(
    z.object({
      id,
      tipo: z.enum(['efectivo', 'tarjeta', 'persona', 'ingreso']),
      nombre: z.string().min(1).max(80),
      diaDeCorte: z.number().int().nullable(),
      diaLimite: z.number().int().nullable(),
      saldoInicial: centavosConSigno,
    }),
  ),
  categorias: z.array(z.object({ id, nombre: z.string().min(1).max(80), color: z.enum(COLORES_DE_CATEGORIA), icono: z.string().min(1).max(16) })),
  sobres: z.array(z.object({ id, nombre: z.string().min(1).max(80), tipo: z.enum(['gasto', 'ahorro']), meta: centavosPositivos, asignado: centavosPositivos })),
  pagos: z.array(z.object({ id, cuentaId: id, descripcion: z.string().min(1).max(120), fecha: z.iso.date(), partes: z.array(parte).min(1).max(20) })),
});

export type DemoParaPasar = z.output<typeof esquemaDeDemoParaPasar>;
