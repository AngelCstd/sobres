import { describe, expect, it } from 'vitest';
import { destinoSegunSesion } from './destino-segun-sesion';

describe('destinoSegunSesion', () => {
  it('sin sesión, cualquier pantalla privada manda al login', () => {
    expect(destinoSegunSesion('/', false)).toBe('/login');
    expect(destinoSegunSesion('/sobres', false)).toBe('/login');
  });

  it('sin sesión, el login se queda donde está', () => {
    expect(destinoSegunSesion('/login', false)).toBeNull();
  });

  it('con sesión, abrir el login manda al inicio', () => {
    expect(destinoSegunSesion('/login', true)).toBe('/');
  });

  it('con sesión, las pantallas privadas se quedan donde están', () => {
    expect(destinoSegunSesion('/sobres', true)).toBeNull();
  });
});
