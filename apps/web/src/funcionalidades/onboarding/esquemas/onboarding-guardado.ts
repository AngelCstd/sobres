import { type Centavos, centavos } from '@presupuestos/dominio/dinero';
import { z } from 'zod';
import { TONOS } from '@/compartido/ui/tonos';
import { PASOS } from '../servicios/onboarding';

export const VERSION_DEL_GUARDADO = 1;

const monto = z
  .string()
  .regex(/^-?\d+$/)
  .transform((digitos): Centavos => centavos(BigInt(digitos)));
const id = z.string().min(1).max(80);
const nombre = z.string().min(1).max(80);

const cuenta = z.discriminatedUnion('tipo', [
  z.object({ id, tipo: z.literal('efectivo'), nombre, saldo: monto }),
  z.object({ id, tipo: z.literal('tarjeta'), nombre, diaDeCorte: z.number().int(), diaLimite: z.number().int(), deuda: monto }),
  z.object({ id, tipo: z.literal('persona'), nombre, meDebe: monto }),
  z.object({ id, tipo: z.literal('ingreso'), nombre }),
]);

const parte = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('gasto'), monto, sobreId: id, categoriaId: id.nullable(), nota: z.string() }),
  z.object({ tipo: z.literal('prestamo'), monto, sobreId: id, personaId: id, nota: z.string() }),
]);

export const esquemaDelOnboardingGuardado = z.object({
  v: z.literal(VERSION_DEL_GUARDADO),
  estado: z.object({
    paso: z.enum(PASOS),
    periodo: z.object({ nombre: z.string().min(1).max(80), inicia: z.iso.date(), termina: z.iso.date() }).nullable(),
    cuentas: z.array(cuenta),
    sobres: z.array(z.object({ id, nombre, tipo: z.enum(['gasto', 'ahorro']), meta: monto, asignado: monto })),
    categorias: z.array(z.object({ id, nombre, tono: z.enum(TONOS), icono: z.string().min(1).max(16) })),
    pagos: z.array(z.object({ id, cuentaId: id, descripcion: z.string().min(1).max(120), fecha: z.iso.date(), partes: z.array(parte).min(1) })),
  }),
});
