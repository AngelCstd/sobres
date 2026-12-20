import { crearClienteDeServidor } from './servidor';

export interface SesionDelServidor {
  readonly usuarioId: string;
  readonly correo: string;
  readonly nombre: string | null;
  readonly token: string;
}

function nombreDe(metadatos: unknown): string | null {
  if (typeof metadatos !== 'object' || metadatos === null) {
    return null;
  }
  const { nombre, full_name: completo } = metadatos as { readonly nombre?: unknown; readonly full_name?: unknown };
  if (typeof nombre === 'string' && nombre.trim() !== '') {
    return nombre.trim();
  }
  return typeof completo === 'string' && completo.trim() !== '' ? completo.trim() : null;
}

export async function leerSesion(): Promise<SesionDelServidor | null> {
  const supabase = await crearClienteDeServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (claims === undefined || typeof claims.sub !== 'string') {
    return null;
  }
  const { data: guardada } = await supabase.auth.getSession();
  if (guardada.session === null) {
    return null;
  }
  return {
    usuarioId: claims.sub,
    correo: typeof claims.email === 'string' ? claims.email : '',
    nombre: nombreDe(claims.user_metadata),
    token: guardada.session.access_token,
  };
}
