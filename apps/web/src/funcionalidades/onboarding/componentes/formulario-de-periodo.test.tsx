import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FormularioDePeriodo } from './formulario-de-periodo';

const sugerido = { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' };

function renderizar(hoy = '2026-12-20') {
  const alGuardar = vi.fn();
  render(<FormularioDePeriodo sugerido={sugerido} guardado={null} hoy={hoy} alGuardar={alGuardar} />);
  return alGuardar;
}

describe('FormularioDePeriodo', () => {
  it('Este mes manda del 1 al último día del mes sin mostrar calendarios', async () => {
    const alGuardar = renderizar();

    expect(screen.queryByLabelText('Desde')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar a planear' }));
    expect(alGuardar).toHaveBeenCalledWith({ nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' });
  });

  it('elegir Esta quincena manda las fechas de la quincena en la que cae hoy', async () => {
    const alGuardar = renderizar('2026-12-20');

    await userEvent.click(screen.getByRole('radio', { name: 'Esta quincena' }));
    await userEvent.click(screen.getByRole('button', { name: 'Empezar a planear' }));
    expect(alGuardar).toHaveBeenCalledWith({ nombre: 'Diciembre 2026', inicia: '2026-12-16', termina: '2026-12-31' });
  });

  it('Otras fechas muestra Desde y Hasta y manda lo que escribas', async () => {
    const alGuardar = renderizar();

    await userEvent.click(screen.getByRole('radio', { name: 'Otras fechas' }));
    const desde = screen.getByLabelText('Desde');
    await userEvent.clear(desde);
    await userEvent.type(desde, '2026-12-05');
    expect(screen.getByLabelText('Hasta')).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar a planear' }));
    expect(alGuardar).toHaveBeenCalledWith({ nombre: 'Diciembre 2026', inicia: '2026-12-05', termina: '2026-12-31' });
  });
});
