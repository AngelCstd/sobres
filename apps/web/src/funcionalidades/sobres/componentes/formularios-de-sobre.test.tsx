import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type EdicionDeSobres, ProveedorDeEdicionDeSobres } from '../hooks/edicion-de-sobres';
import { EditarSobre, FormularioDeSobreNuevo } from './formularios-de-sobre';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  vi.clearAllMocks();
});

function pintar(contenido: ReactNode, cambios: Partial<EdicionDeSobres> = {}) {
  const acciones = {
    crear: vi.fn<EdicionDeSobres['crear']>(() => Promise.resolve({ tipo: 'listo' as const, id: 's-nuevo' })),
    guardar: vi.fn<EdicionDeSobres['guardar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    eliminar: vi.fn<EdicionDeSobres['eliminar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    archivar: vi.fn<EdicionDeSobres['archivar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    ...cambios,
  };
  render(<ProveedorDeEdicionDeSobres acciones={acciones}>{contenido}</ProveedorDeEdicionDeSobres>);
  return { acciones, usuario: userEvent.setup() };
}

describe('Nuevo sobre', () => {
  it('no trae tipo elegido y pide elegir cómo funciona antes de crear', async () => {
    const { acciones, usuario } = pintar(<FormularioDeSobreNuevo />);
    expect(screen.getAllByRole<HTMLInputElement>('radio').some((opcion) => opcion.checked)).toBe(false);
    await usuario.click(screen.getByRole('button', { name: 'Crear sobre' }));
    expect(screen.getByRole('alert').textContent).toContain('Elige cómo funciona.');
    expect(acciones.crear).not.toHaveBeenCalled();
  });

  it('crea un sobre para ahorrar con su meta y abre su detalle', async () => {
    const { acciones, usuario } = pintar(<FormularioDeSobreNuevo />);
    await usuario.click(screen.getByRole('radio', { name: /Para ahorrar/ }));
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Vacaciones');
    await usuario.type(screen.getByRole('textbox', { name: 'Meta por periodo' }), '1,000');
    await usuario.click(screen.getByRole('button', { name: 'Crear sobre' }));
    expect(acciones.crear).toHaveBeenCalledWith({ tipo: 'ahorro', nombre: 'Vacaciones', metaCentavos: '100000', icono: null });
    expect(router.replace).toHaveBeenCalledWith('/sobres/s-nuevo');
  });
});

describe('Emoji del sobre', () => {
  it('el emoji de un sobre nuevo es opcional y el que eliges se manda', async () => {
    const { acciones, usuario } = pintar(<FormularioDeSobreNuevo />);
    await usuario.click(screen.getByRole('radio', { name: /Para gastar/ }));
    expect(screen.getAllByRole<HTMLInputElement>('radio', { name: '🛒' })[0]?.checked).toBe(false);
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Súper');
    await usuario.click(screen.getByRole('radio', { name: '🛒' }));
    await usuario.click(screen.getByRole('button', { name: 'Crear sobre' }));
    expect(acciones.crear).toHaveBeenCalledWith({ tipo: 'gasto', nombre: 'Súper', metaCentavos: '0', icono: '🛒' });
  });

  it('editar trae el emoji actual elegido y manda el nuevo', async () => {
    const { acciones, usuario } = pintar(<EditarSobre sobre={{ id: 's-comida', tipo: 'gasto', nombre: 'Comida', meta: '3,000.00', icono: '🍜' }} />);
    expect(screen.getByRole<HTMLInputElement>('radio', { name: '🍜' }).checked).toBe(true);
    await usuario.click(screen.getByRole('radio', { name: '🌮' }));
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(acciones.guardar).toHaveBeenCalledWith('s-comida', { nombre: 'Comida', metaCentavos: '300000', icono: '🌮' });
  });
});

describe('Editar sobre', () => {
  const comida = { id: 's-comida', tipo: 'gasto' as const, nombre: 'Comida', meta: '3,000.00', icono: '🍜' };

  it('guarda el nombre y la meta nuevos y regresa al detalle', async () => {
    const { acciones, usuario } = pintar(<EditarSobre sobre={comida} />);
    const meta = screen.getByRole('textbox', { name: 'Meta por periodo' });
    await usuario.clear(meta);
    await usuario.type(meta, '2,500');
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(acciones.guardar).toHaveBeenCalledWith('s-comida', { nombre: 'Comida', metaCentavos: '250000', icono: '🍜' });
    expect(router.replace).toHaveBeenCalledWith('/sobres/s-comida');
  });

  it('eliminar un sobre con movimientos ofrece archivarlo y regresa a tus sobres', async () => {
    const { acciones, usuario } = pintar(<EditarSobre sobre={comida} />, { eliminar: vi.fn(() => Promise.resolve({ tipo: 'tiene_movimientos' as const })) });
    await usuario.click(screen.getByRole('button', { name: 'Eliminar sobre' }));
    await usuario.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    expect(await screen.findByText('Comida tiene movimientos')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Archivar en su lugar' }));
    expect(acciones.archivar).toHaveBeenCalledWith('s-comida');
    expect(router.replace).toHaveBeenCalledWith('/sobres');
  });
});
