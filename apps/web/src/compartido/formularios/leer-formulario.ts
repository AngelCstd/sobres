import type { z } from 'zod';

export type ErroresDeCampos = Readonly<Partial<Record<string, string>>>;

export type Lectura<T> = { readonly ok: true; readonly datos: T } | { readonly ok: false; readonly errores: ErroresDeCampos };

export function leerFormulario<E extends z.ZodType>(esquema: E, entrada: Readonly<Record<string, unknown>>): Lectura<z.output<E>> {
  const resultado = esquema.safeParse(entrada);
  if (resultado.success) {
    return { ok: true, datos: resultado.data };
  }
  const errores: Record<string, string> = {};
  for (const problema of resultado.error.issues) {
    const campo = String(problema.path[0] ?? 'formulario');
    errores[campo] ??= problema.message;
  }
  return { ok: false, errores };
}

export function datosDe(formulario: FormData): Readonly<Record<string, unknown>> {
  return Object.fromEntries(formulario.entries());
}
