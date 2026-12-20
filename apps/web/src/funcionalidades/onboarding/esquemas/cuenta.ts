import { centavos, negar } from '@presupuestos/dominio/dinero';
import { z } from 'zod';
import { montoNoNegativo, nombre } from '@/compartido/formularios/campos';

const dia = z.coerce
  .number({ error: 'Escribe un día del 1 al 31.' })
  .int({ error: 'Escribe un día del 1 al 31.' })
  .min(1, { error: 'Escribe un día del 1 al 31.' })
  .max(31, { error: 'Escribe un día del 1 al 31.' });

export const esquemaDeCuenta = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('efectivo'), nombre, saldo: montoNoNegativo }),
  z.object({ tipo: z.literal('tarjeta'), nombre, diaDeCorte: dia, diaLimite: dia, deuda: montoNoNegativo }),
  z
    .object({
      tipo: z.literal('persona'),
      nombre,
      relacion: z.enum(['meDebe', 'leDebo', 'aMano'], { error: 'Elige cómo están hoy.' }),
      monto: montoNoNegativo,
    })
    .transform(({ relacion, monto, ...resto }) => ({
      ...resto,
      meDebe: relacion === 'aMano' ? centavos(0n) : relacion === 'leDebo' ? negar(monto) : monto,
    })),
  z.object({ tipo: z.literal('ingreso'), nombre }),
], { error: 'Elige qué tipo de cuenta es.' });

export type CuentaCapturada = z.output<typeof esquemaDeCuenta>;
