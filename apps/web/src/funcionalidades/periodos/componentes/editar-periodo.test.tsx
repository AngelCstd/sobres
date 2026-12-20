import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResultadoDeEditarPeriodo } from '../acciones/editar-periodo';
import { RESUMEN_DE_PRUEBA } from '../servicios/periodos-de-prueba';
import { EditarPeriodo } from './editar-periodo';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const abierto = { ...RESUMEN_DE_PRUEBA.periodo, estado: 'en_curso' as const };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Editar periodo', () => {
  it('cambia el nombre, manda solo eso y regresa al detalle', async () => {
    const editar = vi.fn((): Promise<ResultadoDeEditarPeriodo> => Promise.resolve({ tipo: 'listo' }));
    render(<EditarPeriodo periodo={abierto} volverA="/periodo" editar={editar} />);
    const usuario = userEvent.setup();
    const nombre = screen.getByRole('textbox', { name: 'Nombre' });
    await usuario.clear(nombre);
    await usuario.type(nombre, 'Diciembre');
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(editar).toHaveBeenCalledWith('p-dic', { nombre: 'Diciembre' });
    expect(router.replace).toHaveBeenCalledWith('/periodo');
  });

  it('si el back no deja acortarlo, enseña el motivo y no se va', async () => {
    const editar = vi.fn((): Promise<ResultadoDeEditarPeriodo> => Promise.resolve({ tipo: 'error', mensaje: 'Con esas fechas quedarían fuera movimientos que ya registraste. Elige una fecha de fin más tarde.' }));
    render(<EditarPeriodo periodo={abierto} volverA="/periodo" editar={editar} />);
    const usuario = userEvent.setup();
    await usuario.clear(screen.getByRole('textbox', { name: 'Nombre' }));
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Dic');
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText(/quedarían fuera movimientos/)).toBeDefined();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('en un periodo cerrado solo deja cambiar el nombre', () => {
    render(<EditarPeriodo periodo={{ ...abierto, estado: 'cerrado' }} volverA="/periodo/p-dic" editar={vi.fn()} />);
    expect(screen.getByText('Este periodo ya está cerrado: solo puedes cambiarle el nombre.')).toBeDefined();
    expect(screen.queryByLabelText('¿Cuándo termina?')).toBeNull();
  });
});
