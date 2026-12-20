import { type Centavos, centavosDesdeTexto } from '@presupuestos/dominio/dinero';
import { esIconoDeCategoria } from '@presupuestos/dominio/categorias';
import { z } from 'zod';
import { nombre } from '@/compartido/formularios/campos';
import { TONOS } from '@/compartido/ui/tonos';

const opcional = z
  .string()
  .nullish()
  .transform((valor) => valor ?? null);

export const esquemaDeCategorias = z.array(
  z.object({
    id: z.string(),
    nombre: z.string(),
    sinCategoria: z
      .boolean()
      .nullish()
      .transform((valor) => valor ?? false),
    color: z
      .enum(TONOS)
      .nullish()
      .catch(null)
      .transform((valor) => valor ?? null),
    icono: opcional,
    archivada: z
      .boolean()
      .nullish()
      .transform((valor) => valor ?? false),
    gastado: z.string().transform((texto, contexto): Centavos => {
      const monto = centavosDesdeTexto(texto);
      if (monto === null) {
        contexto.addIssue({ code: 'custom', message: 'Monto inválido' });
        return z.NEVER;
      }
      return monto;
    }),
  }),
);

export type CategoriaLeida = z.infer<typeof esquemaDeCategorias>[number];

export const esquemaDeCategoriaEnviada = z.object({
  nombre: z.string().trim().min(1).max(60),
  color: z.enum(TONOS),
  icono: z.string().refine(esIconoDeCategoria),
});

export type CategoriaEnviada = z.input<typeof esquemaDeCategoriaEnviada>;

export const esquemaDeCategoriaCapturada = z.object({
  nombre,
  color: z.enum(TONOS, { error: 'Elige un color.' }),
  icono: z.string({ error: 'Elige un ícono.' }).refine(esIconoDeCategoria, { error: 'Elige un ícono.' }),
});

export const esquemaDeCategoriaCreada = z.object({ id: z.string() });
