import { describe, expect, it } from 'vitest';
import { leerEntorno } from './entorno';

describe('leerEntorno', () => {
  it('lee la URL de Supabase, su clave pública y la URL de la API', () => {
    expect(
      leerEntorno({
        NEXT_PUBLIC_SUPABASE_URL: 'https://proyecto.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
        API_URL: 'http://localhost:3001',
      }),
    ).toEqual({
      supabaseUrl: 'https://proyecto.supabase.co',
      supabaseClavePublica: 'sb_publishable_x',
      apiUrl: 'http://localhost:3001',
    });
  });

  it('si falta una variable, el error dice cuál y en qué archivo ponerla', () => {
    expect(() =>
      leerEntorno({ NEXT_PUBLIC_SUPABASE_URL: 'https://proyecto.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'x' }),
    ).toThrow('Faltan o no son válidas estas variables en apps/web/.env.local: API_URL');
  });
});
