import { COLORES_DE_CATEGORIA, esIconoDeCategoria } from '@presupuestos/dominio';
import { z } from 'zod';

export const incluirArchivados = z
  .enum(['true', 'false'])
  .optional()
  .transform((valor) => valor === 'true');

export const esquemaDeListado = z.object({ incluirArchivados });

export function sinCambios(datos: Readonly<Record<string, unknown>>): boolean {
  return Object.values(datos).every((valor) => valor === undefined);
}

export const nombreNuevo = z.string().trim().min(1).max(80).optional();

export const iconoNuevo = z.string().refine(esIconoDeCategoria, { error: 'El ícono debe ser un solo emoji.' }).nullable().optional();

export const colorNuevo = z.enum(COLORES_DE_CATEGORIA).nullable().optional();

export const archivadoNuevo = z.boolean().optional();

export const descripcionDeSobre = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((valor) => (valor === null || valor === '' ? null : valor));

export function conAlMenosUnCambio<Forma extends z.ZodRawShape>(forma: Forma) {
  return z.strictObject(forma).refine((datos) => !sinCambios(datos), { error: 'Manda al menos un cambio.' });
}
