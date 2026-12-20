import { esIconoDeCategoria } from '@presupuestos/dominio/categorias';
import { z } from 'zod';
import { nombre } from '@/compartido/formularios/campos';
import { TONOS } from '@/compartido/ui/tonos';

export const esquemaDeCategoria = z.object({
  nombre,
  tono: z.enum(TONOS, { error: 'Elige un color.' }),
  icono: z.string({ error: 'Elige un ícono.' }).refine(esIconoDeCategoria, { error: 'Elige un ícono.' }),
});

export type CategoriaCapturada = z.output<typeof esquemaDeCategoria>;
