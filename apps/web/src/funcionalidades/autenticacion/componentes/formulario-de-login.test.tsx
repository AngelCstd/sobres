import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { EstadoDeLogin } from '../servicios/iniciar-sesion-con';
import { type AccionDeLogin, FormularioDeLogin } from './formulario-de-login';

function accionQueResponde(estado: EstadoDeLogin) {
  return vi.fn<AccionDeLogin>().mockResolvedValue(estado);
}

describe('FormularioDeLogin', () => {
  it('muestra los campos de correo y contraseña con su etiqueta y el botón Entrar', () => {
    render(<FormularioDeLogin accion={accionQueResponde({ tipo: 'inicial' })} />);

    expect(screen.getByLabelText('Correo')).toHaveProperty('type', 'email');
    expect(screen.getByLabelText('Contraseña')).toHaveProperty('type', 'password');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDefined();
  });

  it('envía a la acción lo que se escribió', async () => {
    const accion = accionQueResponde({ tipo: 'inicial' });
    render(<FormularioDeLogin accion={accion} />);

    await userEvent.type(screen.getByLabelText('Correo'), 'angel@correo.com');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    const datos = accion.mock.calls[0]?.[1];
    expect(datos?.get('correo')).toBe('angel@correo.com');
    expect(datos?.get('contrasena')).toBe('secreta');
  });

  it('muestra como alerta el error que devuelve la acción y conserva el correo', async () => {
    const accion = accionQueResponde({ tipo: 'error', mensaje: 'Correo o contraseña incorrectos.', correo: 'angel@correo.com' });
    render(<FormularioDeLogin accion={accion} />);

    await userEvent.type(screen.getByLabelText('Correo'), 'angel@correo.com');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Correo o contraseña incorrectos.');
    expect(screen.getByLabelText('Correo')).toHaveProperty('value', 'angel@correo.com');
  });

  it('el botón del ojo muestra y oculta la contraseña', async () => {
    render(<FormularioDeLogin accion={accionQueResponde({ tipo: 'inicial' })} />);

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(screen.getByLabelText('Contraseña')).toHaveProperty('type', 'text');

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(screen.getByLabelText('Contraseña')).toHaveProperty('type', 'password');
  });

  it('con error, la contraseña queda marcada como inválida y ligada al aviso', async () => {
    const accion = accionQueResponde({ tipo: 'error', mensaje: 'Correo o contraseña incorrectos.', correo: 'angel@correo.com' });
    render(<FormularioDeLogin accion={accion} />);

    await userEvent.type(screen.getByLabelText('Correo'), 'angel@correo.com');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    const aviso = await screen.findByRole('alert');
    const contrasena = screen.getByLabelText('Contraseña');
    expect(contrasena.getAttribute('aria-invalid')).toBe('true');
    expect(contrasena.getAttribute('aria-describedby')).toBe(aviso.id);
  });
});
