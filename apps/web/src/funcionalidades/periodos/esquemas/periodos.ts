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
  id: z.string(),
  nombre: z.string(),
  inicia: z.string(),
  termina: z.string(),
  hoy: z.string(),
  diasQueQuedan: z.number().int(),
  estado: z.enum(['por_empezar', 'en_curso', 'terminado', 'cerrado']),
});

export type PeriodoLeido = z.infer<typeof esquemaDelPeriodo>;

export const esquemaDelPeriodoActual = z.object({ periodo: esquemaDelPeriodo });

export const esquemaDelResumenDelPeriodo = z.object({
  periodo: esquemaDelPeriodo,
  entro: monto,
  gastaste: monto,
  porSobre: z.array(z.object({ sobreId: z.string(), nombre: z.string(), gastado: monto })),
});

export type ResumenDelPeriodo = z.infer<typeof esquemaDelResumenDelPeriodo>;

const sobreDeLaVista = z.object({ sobreId: z.string(), nombre: z.string(), tipo: z.string(), monto });

export const esquemaDeVistaPrevia = z.object({
  periodoId: z.string(),
  sobrantes: z.array(sobreDeLaVista),
  negativos: z.array(sobreDeLaVista),
  porRepartir: monto,
  porRepartirConSobrantes: monto,
  ahorraste: monto.nullish().transform((valor) => valor ?? null),
  siguienteSugerido: z.object({ inicia: z.string(), termina: z.string(), nombre: z.string() }),
});

export type VistaPrevia = z.infer<typeof esquemaDeVistaPrevia>;

export const esquemaDePeriodos = z.array(z.object({ id: z.string(), nombre: z.string(), inicia: z.string(), termina: z.string(), cerrado: z.boolean() }));

export type PeriodoDeLaLista = z.infer<typeof esquemaDePeriodos>[number];

export const esquemaDelAhorro = z.array(
  z.object({ id: z.string(), nombre: z.string(), inicia: z.string(), termina: z.string(), cerrado: z.boolean(), ahorrado: monto, acumulado: monto }),
);

export type AhorroDelPeriodo = z.infer<typeof esquemaDelAhorro>[number];

export const esquemaDelCierreHecho = z.object({
  siguientePeriodo: z.object({ id: z.string(), inicia: z.string(), termina: z.string() }).loose(),
});

export const DECISIONES = ['cubrir', 'arrastrar'] as const;

export type Decision = (typeof DECISIONES)[number];

export const esquemaDelAvance = z.object({
  periodoId: z.string(),
  paso: z.number().int().min(1).max(4),
  decisiones: z.record(z.string(), z.enum(DECISIONES)),
  siguiente: z.enum(['sugerido', 'quincena', 'otras']).nullable(),
  termina: z.string(),
  nombre: z.string(),
});

export type AvanceDelCierre = z.infer<typeof esquemaDelAvance>;
