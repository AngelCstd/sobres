import { centavos, negar } from '@presupuestos/dominio/dinero';
import { z } from 'zod';
import { montoNoNegativo, nombre } from '@/compartido/formularios/campos';
import type { CuentaEnviada } from './cuenta-enviada';

const MENSAJE_DEL_DIA = 'Escribe un día del 1 al 31.';

const dia = z.coerce.number({ error: MENSAJE_DEL_DIA }).int({ error: MENSAJE_DEL_DIA }).min(1, { error: MENSAJE_DEL_DIA }).max(31, { error: MENSAJE_DEL_DIA });

const oculta = z
  .string()
  .optional()
  .transform((valor) => valor === 'si');

const icono = z
  .string()
  .optional()
  .transform((valor) => (valor === undefined || valor === '' ? null : valor));

export const esquemaDeCuentaNueva = z
  .discriminatedUnion(
    'tipo',
    [
      z.object({ tipo: z.literal('efectivo'), nombre, icono, oculta, saldo: montoNoNegativo }),
      z.object({ tipo: z.literal('tarjeta'), nombre, icono, oculta, diaDeCorte: dia, diaLimite: dia, deuda: montoNoNegativo }),
      z.object({ tipo: z.literal('inversion'), nombre, icono, oculta, saldo: montoNoNegativo }),
      z.object({ tipo: z.literal('persona'), nombre, icono, relacion: z.enum(['meDebe', 'leDebo', 'aMano']).optional(), monto: montoNoNegativo }),
      z.object({ tipo: z.literal('ingreso'), nombre, icono }),
    ],
    { error: 'Elige qué tipo de cuenta es.' },
  )
  .transform((cuenta): CuentaEnviada => {
    const base = { tipo: cuenta.tipo, nombre: cuenta.nombre, icono: cuenta.icono, diaDeCorte: null, diaLimite: null };
    const oculta = 'oculta' in cuenta && cuenta.oculta ? { oculta: true } : {};
    switch (cuenta.tipo) {
      case 'efectivo':
      case 'inversion':
        return { ...base, ...oculta, saldoInicial: String(cuenta.saldo) };
      case 'tarjeta':
        return { ...base, ...oculta, diaDeCorte: cuenta.diaDeCorte, diaLimite: cuenta.diaLimite, saldoInicial: String(negar(cuenta.deuda)) };
      case 'persona':
        return { ...base, saldoInicial: String(cuenta.relacion === 'leDebo' ? negar(cuenta.monto) : cuenta.relacion === 'meDebe' ? cuenta.monto : centavos(0n)) };
      case 'ingreso':
        return { ...base, saldoInicial: '0' };
    }
  });

export const esquemaDeCambiosDeCuenta = z.object({ nombre, icono, oculta, diaDeCorte: dia.optional(), diaLimite: dia.optional() });
