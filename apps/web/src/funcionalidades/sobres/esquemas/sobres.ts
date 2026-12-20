import { type Centavos, centavos, centavosDesdeTexto } from '@presupuestos/dominio/dinero';
import { z } from 'zod';

const monto = z.string().transform((texto, contexto): Centavos => {
  const leido = centavosDesdeTexto(texto);
  if (leido === null) {
    contexto.addIssue({ code: 'custom', message: 'Monto inválido' });
    return z.NEVER;
  }
  return leido;
});

const cero = monto.optional().transform((valor) => valor ?? centavos(0n));

const opcional = z
  .string()
  .nullish()
  .transform((valor) => valor ?? null);

export const esquemaDeSobres = z.array(
  z.object({
    sobre: z.object({
      id: z.string(),
      tipo: z.enum(['por_repartir', 'gasto', 'ahorro', 'pago_tarjeta']),
      nombre: z.string(),
      montoObjetivo: cero,
      cuentaTarjetaId: opcional,
      icono: opcional,
      color: opcional,
      descripcion: opcional,
    }),
    estado: z.object({
      asignado: cero,
      gastado: cero,
      falta: cero,
      disponible: cero,
      aportadoEstePeriodo: cero,
      acumulado: cero,
      saldo: cero,
    }),
  }),
);

export const esquemaDeTarjetas = z.array(z.object({ id: z.string(), tipo: z.string(), nombre: z.string(), saldo: monto }));

export const esquemaDeMovimientosDelSobre = z.array(
  z.object({
    fecha: z.string(),
    clase: z.string(),
    monto,
    transaccionId: opcional,
    descripcion: opcional,
  }),
);

export const esquemaDelPeriodoActual = z.object({
  periodo: z.object({ id: z.string(), nombre: z.string(), inicia: z.string(), termina: z.string(), hoy: z.string() }),
});

export type SobreLeido = z.infer<typeof esquemaDeSobres>[number];
export type TarjetaLeida = z.infer<typeof esquemaDeTarjetas>[number];
export type MovimientoDelSobre = z.infer<typeof esquemaDeMovimientosDelSobre>[number];
export type PeriodoActual = z.infer<typeof esquemaDelPeriodoActual>['periodo'];
