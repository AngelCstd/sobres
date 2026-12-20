import { type Credenciales, esquemaDeCredenciales } from '../esquemas/credenciales';

export type EstadoDeLogin =
  | { readonly tipo: 'inicial' }
  | { readonly tipo: 'error'; readonly mensaje: string; readonly correo: string };

export type ResultadoDeLogin = EstadoDeLogin | { readonly tipo: 'listo' };

export interface DependenciasDeLogin {
  readonly entrar: (credenciales: Credenciales) => Promise<string | null>;
  readonly prepararUsuario: (token: string) => Promise<boolean>;
}

export const ESTADO_INICIAL_DE_LOGIN: EstadoDeLogin = { tipo: 'inicial' };

export const MENSAJES_DE_LOGIN = {
  credencialesIncorrectas: 'Correo o contraseña incorrectos.',
  sinPreparar: 'Entraste, pero no pudimos preparar tu cuenta. Revisa que la API esté corriendo e intenta de nuevo.',
} as const;

function comoTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

export async function iniciarSesionCon(
  dependencias: DependenciasDeLogin,
  datos: { readonly correo: unknown; readonly contrasena: unknown },
): Promise<ResultadoDeLogin> {
  const correo = comoTexto(datos.correo);
  const validadas = esquemaDeCredenciales.safeParse(datos);
  if (!validadas.success) {
    return { tipo: 'error', mensaje: validadas.error.issues[0]?.message ?? MENSAJES_DE_LOGIN.credencialesIncorrectas, correo };
  }
  const token = await dependencias.entrar(validadas.data);
  if (token === null) {
    return { tipo: 'error', mensaje: MENSAJES_DE_LOGIN.credencialesIncorrectas, correo };
  }
  if (!(await dependencias.prepararUsuario(token))) {
    return { tipo: 'error', mensaje: MENSAJES_DE_LOGIN.sinPreparar, correo };
  }
  return { tipo: 'listo' };
}
