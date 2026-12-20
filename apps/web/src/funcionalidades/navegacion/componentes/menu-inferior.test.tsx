import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuInferior } from './menu-inferior';

const ruta = vi.hoisted(() => ({ actual: '/' }));

vi.mock('next/navigation', () => ({ usePathname: () => ruta.actual }));

describe('MenuInferior', () => {
  beforeEach(() => {
    ruta.actual = '/';
  });

  it('tiene las cuatro pestañas y en medio un botón Registrar que no navega', () => {
    render(<MenuInferior />);
    expect(screen.getAllByRole('link').map((enlace) => enlace.textContent)).toEqual(['Inicio', 'Sobres', 'Historial', 'Cuentas']);
    expect(screen.getByRole('button', { name: 'Registrar' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('el + abre la hoja con las cinco opciones del diseño y Cancelar la cierra', async () => {
    const usuario = userEvent.setup();
    render(<MenuInferior />);
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));
    const hoja = screen.getByRole('dialog', { name: '¿Qué quieres registrar?' });
    const destinos = within(hoja)
      .getAllByRole('link')
      .map((enlace) => enlace.getAttribute('href'));
    expect(destinos).toEqual(['/registrar/gasto', '/registrar/ingreso', '/registrar/pasar', '/registrar/prestamo', '/sobres/mover']);
    expect(within(hoja).getByRole('link', { name: /Mover entre sobres/ })).toBeDefined();
    await usuario.click(within(hoja).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('la hoja se cierra sola al cambiar de pantalla', async () => {
    const usuario = userEvent.setup();
    const { rerender } = render(<MenuInferior />);
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));
    ruta.actual = '/sobres/mover';
    rerender(<MenuInferior />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('marca como actual la pestaña de la sección en la que estás', () => {
    ruta.actual = '/sobres/abc';
    render(<MenuInferior />);
    expect(screen.getByRole('link', { name: 'Sobres' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Inicio' }).getAttribute('aria-current')).toBeNull();
  });
});
