'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { useActionState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoDeContrasena } from '@/compartido/ui/moleculas/campo-de-contrasena';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { ESTADO_INICIAL_DE_LOGIN, type EstadoDeLogin } from '../servicios/iniciar-sesion-con';

export type AccionDeLogin = (previo: EstadoDeLogin, datos: FormData) => Promise<EstadoDeLogin>;

const ID_DEL_ERROR = 'error-de-login';

export function FormularioDeLogin({ accion }: { readonly accion: AccionDeLogin }) {
  const [estado, enviar, enviando] = useActionState(accion, ESTADO_INICIAL_DE_LOGIN);
  const conError = estado.tipo === 'error';

  return (
    <Formulario action={enviar} className="flex flex-col gap-3.5">
      <CampoDeTexto
        etiqueta="Correo"
        name="correo"
        type="email"
        inputMode="email"
        placeholder="tu@correo.com"
        autoComplete="username"
        autoCapitalize="none"
        defaultValue={conError ? estado.correo : ''}
        required
      />
      <CampoDeContrasena
        etiqueta="Contraseña"
        name="contrasena"
        placeholder="Tu contraseña"
        autoComplete="current-password"
        conError={conError}
        idDelError={ID_DEL_ERROR}
        required
      />
      {conError && <Alerta id={ID_DEL_ERROR}>{estado.mensaje}</Alerta>}
      <Boton type="submit" disabled={enviando} className={conError ? 'mt-1' : 'mt-2.5'}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </Boton>
    </Formulario>
  );
}
