import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose';
import type { RequestHandler, Response } from 'express';

export type VerificarToken = (token: string) => Promise<string | null>;

const PREFIJO_BEARER = 'Bearer ';

export class NoAutenticado extends Error {
  readonly codigo = 'NO_AUTENTICADO';

  constructor() {
    super('Inicia sesión para continuar.');
  }
}

function tokenDe(encabezado: string | undefined): string | null {
  return encabezado?.startsWith(PREFIJO_BEARER) === true ? encabezado.slice(PREFIJO_BEARER.length) : null;
}

export function exigirSesion(verificarToken: VerificarToken): RequestHandler {
  return async (peticion, respuesta, siguiente) => {
    const token = tokenDe(peticion.header('authorization'));
    const usuarioId = token === null ? null : await verificarToken(token);
    if (usuarioId === null) {
      throw new NoAutenticado();
    }
    respuesta.locals['usuarioId'] = usuarioId;
    siguiente();
  };
}

export function usuarioActual(respuesta: Response): string {
  const usuarioId: unknown = respuesta.locals['usuarioId'];
  if (typeof usuarioId !== 'string') {
    throw new NoAutenticado();
  }
  return usuarioId;
}

export interface ConfiguracionDeJwt {
  readonly claves: JWTVerifyGetKey;
  readonly emisor: string;
}

export function crearVerificadorDeJwt(configuracion: ConfiguracionDeJwt): VerificarToken {
  return async (token) => {
    try {
      const { payload } = await jwtVerify(token, configuracion.claves, {
        issuer: configuracion.emisor,
        audience: 'authenticated',
      });
      return typeof payload.sub === 'string' && payload.sub !== '' ? payload.sub : null;
    } catch {
      return null;
    }
  };
}

export function crearVerificadorDeSupabase(urlDeSupabase: string): VerificarToken {
  const emisor = `${urlDeSupabase.replace(/\/+$/, '')}/auth/v1`;
  return crearVerificadorDeJwt({
    claves: createRemoteJWKSet(new URL(`${emisor}/.well-known/jwks.json`)),
    emisor,
  });
}
