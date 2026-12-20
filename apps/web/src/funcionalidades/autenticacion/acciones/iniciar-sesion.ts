'use server';

import { redirect } from 'next/navigation';
import { prepararUsuarioEnLaApi } from '@/servicios/api/preparar-usuario';
import { crearClienteDeServidor } from '@/servicios/supabase/servidor';
import { RUTA_DE_INICIO, RUTA_DE_LOGIN } from '../servicios/destino-segun-sesion';
import { type EstadoDeLogin, iniciarSesionCon } from '../servicios/iniciar-sesion-con';

export async function iniciarSesion(_previo: EstadoDeLogin, datos: FormData): Promise<EstadoDeLogin> {
  const supabase = await crearClienteDeServidor();
  const resultado = await iniciarSesionCon(
    {
      entrar: async (credenciales) => {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: credenciales.correo,
          password: credenciales.contrasena,
        });
        return error === null ? data.session.access_token : null;
      },
      prepararUsuario: prepararUsuarioEnLaApi,
    },
    { correo: datos.get('correo'), contrasena: datos.get('contrasena') },
  );
  if (resultado.tipo === 'listo') {
    redirect(RUTA_DE_INICIO);
  }
  return resultado;
}

export async function cerrarSesion(): Promise<void> {
  const supabase = await crearClienteDeServidor();
  await supabase.auth.signOut();
  redirect(RUTA_DE_LOGIN);
}
