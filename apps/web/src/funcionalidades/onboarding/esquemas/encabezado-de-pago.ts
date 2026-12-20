import { z } from 'zod';
import { elegido, fecha, montoPositivo } from '@/compartido/formularios/campos';

export const esquemaDeEncabezado = z.object({
  total: montoPositivo,
  cuentaId: elegido('Elige con qué pagaste.'),
  fecha,
  descripcion: z.string().trim().min(1, { error: 'Escribe qué fue.' }).max(120, { error: 'Usa 120 letras o menos.' }),
});

export function fechaDentroDelPeriodo(periodo: { readonly inicia: string; readonly termina: string }, hoy: string): string {
  if (hoy < periodo.inicia) {
    return periodo.inicia;
  }
  return hoy > periodo.termina ? periodo.termina : hoy;
}
