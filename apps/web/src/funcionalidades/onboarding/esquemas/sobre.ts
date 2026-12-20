import { z } from 'zod';
import { montoNoNegativo, montoOpcional, nombre } from '@/compartido/formularios/campos';

export const esquemaDeSobre = z
  .object({
    nombre,
    tipo: z.enum(['gasto', 'ahorro'], { error: 'Elige cómo funciona.' }),
    meta: montoNoNegativo,
    asignado: montoOpcional,
  })
  .transform(({ asignado, ...resto }) => ({ ...resto, asignado: asignado ?? resto.meta }));

export type SobreCapturado = z.output<typeof esquemaDeSobre>;
