import { z } from 'zod';

const esquemaDeEntorno = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  API_URL: z.url(),
});

export interface Entorno {
  readonly supabaseUrl: string;
  readonly supabaseClavePublica: string;
  readonly apiUrl: string;
}

export function leerEntorno(variables: Record<string, string | undefined> = process.env): Entorno {
  const resultado = esquemaDeEntorno.safeParse(variables);
  if (!resultado.success) {
    const faltan = resultado.error.issues.map((problema) => problema.path.join('.')).join(', ');
    throw new Error(`Faltan o no son válidas estas variables en apps/web/.env.local: ${faltan}`);
  }
  return {
    supabaseUrl: resultado.data.NEXT_PUBLIC_SUPABASE_URL,
    supabaseClavePublica: resultado.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    apiUrl: resultado.data.API_URL,
  };
}
