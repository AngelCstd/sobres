import { type Centavos, centavos, leerMonto } from '@presupuestos/dominio/dinero';
import { z } from 'zod';

export const MONTO_INVALIDO = 'Escribe una cantidad como 1,250.50';

export const nombre = z
  .string({ error: 'Ponle un nombre.' })
  .trim()
  .min(1, { error: 'Ponle un nombre.' })
  .max(60, { error: 'Usa un nombre de 60 letras o menos.' });

export const montoOpcional = z
  .string()
  .optional()
  .transform((entrada, contexto): Centavos | null => {
    const texto = (entrada ?? '').trim();
    if (texto === '') {
      return null;
    }
    const monto = leerMonto(texto);
    if (monto === null || monto < 0n) {
      contexto.addIssue({ code: 'custom', message: MONTO_INVALIDO });
      return z.NEVER;
    }
    return monto;
  });

export const montoNoNegativo = montoOpcional.transform((monto): Centavos => monto ?? centavos(0n));

export const montoPositivo = montoOpcional.transform((monto, contexto): Centavos => {
  if (monto === null || monto === 0n) {
    contexto.addIssue({ code: 'custom', message: 'Escribe cuánto fue.' });
    return z.NEVER;
  }
  return monto;
});

export const nota = z.string().trim().max(2000, { error: 'Usa 2,000 letras o menos.' }).default('');

export const fecha = z.iso.date({ error: 'Elige una fecha.' });

export const elegido = (mensaje: string) => z.string({ error: mensaje }).min(1, { error: mensaje });
