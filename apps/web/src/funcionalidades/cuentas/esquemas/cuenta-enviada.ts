import { centavosDesdeTexto } from '@presupuestos/dominio/dinero';
import { z } from 'zod';
import { TIPOS_DE_CUENTA_PROPIA } from './cuentas';

const dia = z.number().int().min(1).max(31).nullable();

export const esquemaDeCuentaEnviada = z.object({
  tipo: z.enum(TIPOS_DE_CUENTA_PROPIA),
  nombre: z.string().trim().min(1).max(60),
  icono: z.string().min(1).nullable(),
  oculta: z.boolean().default(false),
  diaDeCorte: dia,
  diaLimite: dia,
  saldoInicial: z.string().transform((texto, contexto) => {
    const monto = centavosDesdeTexto(texto);
    if (monto === null) {
      contexto.addIssue({ code: 'custom', message: 'Monto inválido' });
      return z.NEVER;
    }
    return monto;
  }),
});

export type CuentaEnviada = z.input<typeof esquemaDeCuentaEnviada>;

export const esquemaDeCambiosEnviados = z.object({
  nombre: z.string().trim().min(1).max(60),
  icono: z.string().min(1).nullable(),
  dias: z.object({ diaDeCorte: z.number().int().min(1).max(31), diaLimite: z.number().int().min(1).max(31) }).nullable(),
  oculta: z.boolean().nullable().default(null),
});

export type CambiosEnviados = z.input<typeof esquemaDeCambiosEnviados>;
