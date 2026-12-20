import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { RUTA_DE_LOGIN } from '@/funcionalidades/autenticacion/servicios/destino-segun-sesion';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { ConAvisoDeListo } from '@/funcionalidades/registro/componentes/con-aviso-de-listo';
import { leerSesion } from '@/servicios/supabase/sesion';

export default async function DisenoDeLaApp({ children }: { readonly children: ReactNode }) {
  const sesion = await leerSesion();
  if (sesion === null) {
    redirect(RUTA_DE_LOGIN);
  }
  return (
    <ProveedorDeSesion sesion={{ usuarioId: sesion.usuarioId, correo: sesion.correo, nombre: sesion.nombre }}>
      <ConAvisoDeListo>{children}</ConAvisoDeListo>
    </ProveedorDeSesion>
  );
}
