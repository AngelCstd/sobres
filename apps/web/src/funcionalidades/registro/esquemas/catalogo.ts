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

export const esquemaDelPeriodo = z.object({
  periodo: z.object({
    id: z.string(),
    nombre: z.string(),
    inicia: z.string(),
    termina: z.string(),
    hoy: z.string(),
    estado: z.enum(['por_empezar', 'en_curso', 'terminado', 'cerrado']),
  }),
});

const iconoOpcional = z
  .string()
  .nullish()
  .transform((valor) => valor ?? undefined);

export const esquemaDeCuentas = z.array(z.object({ id: z.string(), tipo: z.string(), nombre: z.string(), saldo: monto, icono: iconoOpcional }));

export const esquemaDeSobres = z.array(
  z.object({
    sobre: z.object({ id: z.string(), tipo: z.string(), nombre: z.string(), icono: iconoOpcional, descripcion: z.string().nullish().transform((valor) => valor ?? null) }),
    estado: z.object({ disponible: monto.optional(), acumulado: monto.optional(), saldo: monto.optional() }),
  }),
);

export const esquemaDeCategorias = z.array(
  z.object({
    id: z.string(),
    nombre: z.string(),
    sinCategoria: z.boolean(),
    sistema: z
      .boolean()
      .nullish()
      .transform((valor) => valor ?? false),
    color: z.string().nullable(),
    icono: z.string().nullable(),
  }),
);

export const esquemaDeRegistro = z.object({ transaccionId: z.string() });

export const esquemaDeCuentaCreada = z.object({ id: z.string() });

export type PeriodoDelRegistro = z.infer<typeof esquemaDelPeriodo>['periodo'];
export type CuentaLeida = z.infer<typeof esquemaDeCuentas>[number];
export type SobreLeido = z.infer<typeof esquemaDeSobres>[number];
export type CategoriaLeida = z.infer<typeof esquemaDeCategorias>[number];
