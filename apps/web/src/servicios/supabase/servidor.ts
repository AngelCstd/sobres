import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { leerEntorno } from '@/lib/entorno';

export async function crearClienteDeServidor() {
  const almacen = await cookies();
  const entorno = leerEntorno();
  return createServerClient(entorno.supabaseUrl, entorno.supabaseClavePublica, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (porGuardar) => {
        try {
          for (const { name, value, options } of porGuardar) {
            almacen.set(name, value, options);
          }
        } catch {
          return;
        }
      },
    },
  });
}
