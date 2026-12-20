import { describe, expect, it } from 'vitest';
import { esquemaDeCredenciales } from './credenciales';

describe('esquemaDeCredenciales', () => {
  it('acepta un correo y una contraseña, y deja el correo sin espacios y en minúsculas', () => {
    expect(esquemaDeCredenciales.parse({ correo: '  Angel@Correo.com ', contrasena: 'secreta' })).toEqual({
      correo: 'angel@correo.com',
      contrasena: 'secreta',
    });
  });

  it('rechaza un correo mal escrito con un mensaje para el usuario', () => {
    const resultado = esquemaDeCredenciales.safeParse({ correo: 'angel@', contrasena: 'secreta' });
    expect(resultado.error?.issues[0]?.message).toBe('Escribe un correo válido.');
  });

  it('rechaza una contraseña vacía con un mensaje para el usuario', () => {
    const resultado = esquemaDeCredenciales.safeParse({ correo: 'angel@correo.com', contrasena: '' });
    expect(resultado.error?.issues[0]?.message).toBe('Escribe tu contraseña.');
  });
});
