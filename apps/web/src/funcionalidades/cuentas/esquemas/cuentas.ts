import { type Centavos, centavosDesdeTexto } from '@presupuestos/dominio/dinero';
import { z } from 'zod';

const monto = z.string().transform((texto, contexto): Centavos => {
  const leido = centavosDesdeTexto(texto);
  if (leido === null) {
    contexto.addIssue({ code: 'custom', message: 'Monto inválido' });
    return z.NEVER;
  }
  return leido;
});

const opcional = z
  .string()
  .nullish()
  .transform((valor) => valor ?? null);

const dia = z
  .number()
  .nullish()
  .transform((valor) => valor ?? null);

export const TIPOS_DE_CUENTA_PROPIA = ['efectivo', 'tarjeta', 'inversion', 'persona', 'ingreso'] as const;

export const TIPOS_QUE_SE_OCULTAN: ReadonlySet<string> = new Set(['efectivo', 'tarjeta', 'inversion']);

const bandera = z
  .boolean()
  .nullish()
  .transform((valor) => valor ?? false);

export type TipoDeCuentaPropia = (typeof TIPOS_DE_CUENTA_PROPIA)[number];

export const esquemaDeCuentas = z.array(
  z.object({
    id: z.string(),
    tipo: z.string(),
    nombre: z.string(),
    saldo: monto,
    diaDeCorte: dia,
    diaLimite: dia,
    icono: opcional,
    archivada: z
      .boolean()
      .nullish()
      .transform((valor) => valor ?? false),
    entroEstePeriodo: monto.nullish().transform((valor) => valor ?? null),
    esInversion: bandera,
    oculta: bandera,
  }).transform(({ esInversion, ...cuenta }) => ({ ...cuenta, tipo: esInversion && cuenta.tipo === 'efectivo' ? 'inversion' : cuenta.tipo })),
);

export type CuentaLeida = z.infer<typeof esquemaDeCuentas>[number];

const fila = z.object({
  origen: z.string(),
  id: z.string(),
  fecha: z.string(),
  descripcion: opcional,
  clase: z.string(),
  monto,
  deshecha: z
    .boolean()
    .nullish()
    .transform((valor) => valor ?? false),
  categoria: z
    .object({ nombre: z.string(), icono: opcional })
    .nullish()
    .transform((valor) => valor ?? null),
});

export const esquemaDeMovimientosDeCuenta = z.object({ movimientos: z.array(fila), siguiente: opcional });

export type MovimientoDeCuenta = z.infer<typeof fila>;

export const esquemaDeCuentaCreada = z.object({ id: z.string() });
