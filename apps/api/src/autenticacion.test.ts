import { exportJWK, generateKeyPair, type JWTPayload, SignJWT, createLocalJWKSet } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { crearVerificadorDeJwt, type VerificarToken } from './autenticacion.js';

const EMISOR = 'https://proyecto.supabase.co/auth/v1';

let firmar: (cambios?: { payload?: JWTPayload; emisor?: string; audiencia?: string; expira?: string }) => Promise<string>;
let firmarConOtraLlave: () => Promise<string>;
let verificar: VerificarToken;

beforeAll(async () => {
  const llaves = await generateKeyPair('ES256');
  const intrusa = await generateKeyPair('ES256');
  const publica = { ...(await exportJWK(llaves.publicKey)), kid: 'llave-1', alg: 'ES256' };
  verificar = crearVerificadorDeJwt({ claves: createLocalJWKSet({ keys: [publica] }), emisor: EMISOR });
  const crear = (llave: typeof llaves.privateKey, cambios: Parameters<typeof firmar>[0] = {}) =>
    new SignJWT(cambios.payload ?? { sub: 'usuario-1' })
      .setProtectedHeader({ alg: 'ES256', kid: 'llave-1' })
      .setIssuer(cambios.emisor ?? EMISOR)
      .setAudience(cambios.audiencia ?? 'authenticated')
      .setIssuedAt()
      .setExpirationTime(cambios.expira ?? '1h')
      .sign(llave);
  firmar = (cambios) => crear(llaves.privateKey, cambios);
  firmarConOtraLlave = () => crear(intrusa.privateKey);
});

describe('verificar la sesión de Supabase', () => {
  it('un token válido da el id del usuario', async () => {
    expect(await verificar(await firmar())).toBe('usuario-1');
  });

  it.each([
    ['vencido', () => firmar({ expira: '-1m' })],
    ['de otro emisor', () => firmar({ emisor: 'https://otro.supabase.co/auth/v1' })],
    ['para otra audiencia', () => firmar({ audiencia: 'anon' })],
    ['firmado con otra llave', () => firmarConOtraLlave()],
    ['sin usuario', () => firmar({ payload: {} })],
    ['que no es un JWT', () => Promise.resolve('no-es-un-token')],
  ])('un token %s no da sesión', async (_caso, crearToken) => {
    expect(await verificar(await crearToken())).toBeNull();
  });
});
