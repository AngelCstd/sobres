import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';
import { destinoSegunSesion } from '@/funcionalidades/autenticacion/servicios/destino-segun-sesion';
import { leerEntorno } from '@/lib/entorno';

export async function actualizarSesion(peticion: NextRequest): Promise<NextResponse> {
  const entorno = leerEntorno();
  let respuesta = NextResponse.next({ request: peticion });
  const supabase = createServerClient(entorno.supabaseUrl, entorno.supabaseClavePublica, {
    cookies: {
      getAll: () => peticion.cookies.getAll(),
      setAll: (porGuardar) => {
        for (const { name, value } of porGuardar) {
          peticion.cookies.set(name, value);
        }
        respuesta = NextResponse.next({ request: peticion });
        for (const { name, value, options } of porGuardar) {
          respuesta.cookies.set(name, value, options);
        }
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  const destino = destinoSegunSesion(peticion.nextUrl.pathname, data?.claims !== undefined);
  if (destino === null) {
    return respuesta;
  }
  const redireccion = NextResponse.redirect(new URL(destino, peticion.url));
  for (const galleta of respuesta.cookies.getAll()) {
    redireccion.cookies.set(galleta);
  }
  return redireccion;
}
