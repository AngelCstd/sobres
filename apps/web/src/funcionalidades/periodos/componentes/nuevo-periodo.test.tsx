import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResultadoDeCrearPeriodo } from '../servicios/crear-periodo';
import { NuevoPeriodo } from './nuevo-periodo';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const sugerido = { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('NuevoPeriodo', () => {
  it('crea el periodo de este mes y te lleva al inicio', async () => {
    const crear = vi.fn((): Promise<ResultadoDeCrearPeriodo> => Promise.resolve({ tipo: 'listo' }));
    render(<NuevoPeriodo sugerido={sugerido} hoy="2026-12-19" crear={crear} />);
    expect(screen.getByRole('radio', { name: 'Este mes' })).toBeDefined();
    expect(screen.getByRole('radio', { name: 'Esta quincena' })).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'Crear periodo' }));
    expect(crear).toHaveBeenCalledWith(sugerido);
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('si falla enseña el error y deja intentar otra vez', async () => {
    const crear = vi.fn((): Promise<ResultadoDeCrearPeriodo> => Promise.resolve({ tipo: 'error', mensaje: 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.' }));
    render(<NuevoPeriodo sugerido={sugerido} hoy="2026-12-19" crear={crear} />);
    await userEvent.click(screen.getByRole('button', { name: 'Crear periodo' }));
    expect(await screen.findByText('No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.')).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'Intentar otra vez' }));
    expect(crear).toHaveBeenCalledTimes(2);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
