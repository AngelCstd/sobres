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

const aviso = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('sobre_en_negativo'), sobreId: z.string(), nombre: z.string(), disponible: monto }),
  z.object({
    tipo: z.literal('pago_de_tarjeta'),
    cuentaId: z.string(),
    nombre: z.string(),
    fechaLimite: z.string(),
    diasQueQuedan: z.number().int(),
    debes: monto,
    apartado: monto,
  }),
  z.object({ tipo: z.literal('sobre_por_acabarse'), sobreId: z.string(), nombre: z.string(), disponible: monto, asignado: monto }),
  z.object({
    tipo: z.literal('te_deben'),
    cuentaId: z.string(),
    nombre: z.string(),
    monto,
    descripcion: z.string().nullish().transform((valor) => valor ?? null),
    fecha: z.string().nullish().transform((valor) => valor ?? null),
  }),
]);

export type AvisoDelResumen = z.infer<typeof aviso>;

const movimiento = z.object({
  transaccionId: z.string(),
  fecha: z.string(),
  descripcion: z.string(),
  clase: z.string(),
  monto,
  cuenta: z.object({ id: z.string(), nombre: z.string(), tipo: z.string() }).nullable(),
  categoria: z.object({ id: z.string(), nombre: z.string(), color: z.string().nullable(), icono: z.string().nullable() }).nullable(),
});

export type MovimientoDelResumen = z.infer<typeof movimiento>;

export const esquemaDelResumen = z.object({
  periodo: z.object({
    id: z.string(),
    nombre: z.string(),
    inicia: z.string(),
    termina: z.string(),
    hoy: z.string(),
    diasQueQuedan: z.number().int(),
    estado: z.enum(['por_empezar', 'en_curso', 'terminado', 'cerrado']),
    sobrante: monto.nullish().transform((valor) => valor ?? null),
  }),
  dinero: z.object({ efectivoYDebito: monto, deudaDeTarjetas: monto, tienes: monto, enCuentasOcultas: monto.nullish().transform((valor) => valor ?? null) }),
  porRepartir: monto,
  avisos: z.array(z.unknown()).transform((avisos) =>
    avisos.flatMap((posible) => {
      const leido = aviso.safeParse(posible);
      return leido.success ? [leido.data] : [];
    }),
  ),
  ultimosMovimientos: z.array(movimiento),
});

export type ResumenDelInicio = z.infer<typeof esquemaDelResumen>;
