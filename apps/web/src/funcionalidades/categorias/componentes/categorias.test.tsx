import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type AccionesDeCategorias, ProveedorDeCategorias } from '../hooks/acciones-de-categorias';
import { FormularioDeCategoria } from './formulario-de-categoria';
import { ListaDeCategorias } from './lista-de-categorias';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  vi.clearAllMocks();
});

function pintar(contenido: ReactNode) {
  const acciones = {
    crear: vi.fn<AccionesDeCategorias['crear']>(() => Promise.resolve({ tipo: 'listo' as const, id: 'k-nueva' })),
    guardar: vi.fn<AccionesDeCategorias['guardar']>(() => Promise.resolve({ tipo: 'listo' as const, id: 'k1' })),
    eliminar: vi.fn<AccionesDeCategorias['eliminar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    archivar: vi.fn<AccionesDeCategorias['archivar']>(() => Promise.resolve({ tipo: 'listo' as const })),
  };
  render(<ProveedorDeCategorias acciones={acciones}>{contenido}</ProveedorDeCategorias>);
  return { acciones, usuario: userEvent.setup() };
}

describe('Categorías', () => {
  it('cada categoría propia lleva a editarla y Sin categoría no', () => {
    pintar(
      <ListaDeCategorias
        filas={[
          { id: 'k1', nombre: 'Súper', icono: '🥦', tono: 'salvia', gastado: 'Nada este periodo', editable: true },
          { id: 'k-sin', nombre: 'Sin categoría', icono: '🏷️', tono: null, gastado: 'Nada este periodo', editable: false },
        ]}
      />,
    );
    expect(screen.getByRole('link', { name: /Súper/ }).getAttribute('href')).toBe('/perfil/categorias/k1/editar');
    expect(screen.queryByRole('link', { name: /Sin categoría/ })).toBeNull();
    expect(screen.getByRole('link', { name: '+ Nueva categoría' }).getAttribute('href')).toBe('/perfil/categorias/nueva');
  });

  it('una categoría nueva no trae color ni emoji elegidos y los pide', async () => {
    const { acciones, usuario } = pintar(<FormularioDeCategoria />);
    expect(screen.getAllByRole<HTMLInputElement>('radio').some((opcion) => opcion.checked)).toBe(false);
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Gatos');
    await usuario.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(screen.getByText('Elige un color.')).toBeDefined();
    expect(screen.getByText('Elige un ícono.')).toBeDefined();
    expect(acciones.crear).not.toHaveBeenCalled();
  });

  it('crea la categoría con su color y emoji y regresa a la lista', async () => {
    const { acciones, usuario } = pintar(<FormularioDeCategoria />);
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Gatos');
    await usuario.click(screen.getByRole('radio', { name: 'Durazno' }));
    await usuario.click(screen.getByRole('radio', { name: '🐱' }));
    await usuario.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(acciones.crear).toHaveBeenCalledWith({ nombre: 'Gatos', color: 'durazno', icono: '🐱' });
    expect(router.replace).toHaveBeenCalledWith('/perfil/categorias');
  });

  it('editar guarda los cambios y deja archivar la categoría', async () => {
    const { acciones, usuario } = pintar(<FormularioDeCategoria categoria={{ id: 'k1', nombre: 'Súper', color: 'salvia', icono: '🥦' }} />);
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(acciones.guardar).toHaveBeenCalledWith('k1', { nombre: 'Súper', color: 'salvia', icono: '🥦' });
    await usuario.click(screen.getByRole('button', { name: 'Archivar categoría' }));
    await usuario.click(screen.getByRole('button', { name: 'Sí, archivar' }));
    expect(acciones.archivar).toHaveBeenCalledWith('k1');
  });
});
