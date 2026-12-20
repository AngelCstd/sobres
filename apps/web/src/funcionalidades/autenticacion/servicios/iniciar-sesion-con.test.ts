import { describe, expect, it, vi } from 'vitest';
import { type DependenciasDeLogin, iniciarSesionCon, MENSAJES_DE_LOGIN } from './iniciar-sesion-con';

function dependencias(cambios: Partial<DependenciasDeLogin> = {}) {
  return {
    entrar: vi.fn<DependenciasDeLogin['entrar']>().mockResolvedValue('token-de-supabase'),
    prepararUsuario: vi.fn<DependenciasDeLogin['prepararUsuario']>().mockResolvedValue(true),
    ...cambios,
  };
}

const datosValidos = { correo: 'angel@correo.com', contrasena: 'secreta' };

describe('iniciarSesionCon', () => {
  it('con datos inválidos responde el error sin llamar a Supabase y conserva el correo escrito', async () => {
    const deps = dependencias();
    const resultado = await iniciarSesionCon(deps, { correo: 'angel@', contrasena: 'secreta' });

    expect(resultado).toEqual({ tipo: 'error', mensaje: 'Escribe un correo válido.', correo: 'angel@' });
    expect(deps.entrar).not.toHaveBeenCalled();
  });

  it('con credenciales incorrectas responde un error genérico y no prepara al usuario', async () => {
    const deps = dependencias({ entrar: vi.fn<DependenciasDeLogin['entrar']>().mockResolvedValue(null) });
    const resultado = await iniciarSesionCon(deps, datosValidos);

    expect(resultado).toEqual({ tipo: 'error', mensaje: MENSAJES_DE_LOGIN.credencialesIncorrectas, correo: 'angel@correo.com' });
    expect(deps.prepararUsuario).not.toHaveBeenCalled();
  });

  it('con credenciales correctas prepara al usuario con su token y queda listo', async () => {
    const deps = dependencias();
    const resultado = await iniciarSesionCon(deps, datosValidos);

    expect(deps.entrar).toHaveBeenCalledWith(datosValidos);
    expect(deps.prepararUsuario).toHaveBeenCalledWith('token-de-supabase');
    expect(resultado).toEqual({ tipo: 'listo' });
  });

  it('si la API no prepara al usuario, avisa en lugar de entrar a una app vacía', async () => {
    const deps = dependencias({ prepararUsuario: vi.fn<DependenciasDeLogin['prepararUsuario']>().mockResolvedValue(false) });
    const resultado = await iniciarSesionCon(deps, datosValidos);

    expect(resultado).toEqual({ tipo: 'error', mensaje: MENSAJES_DE_LOGIN.sinPreparar, correo: 'angel@correo.com' });
  });
});
