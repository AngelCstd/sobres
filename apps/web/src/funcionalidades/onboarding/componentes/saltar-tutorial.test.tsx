import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PasarDemo } from '../hooks/use-pasar-a-mi-cuenta';
import { ESTADO_INICIAL_DE_ONBOARDING } from '../servicios/onboarding';
import { Onboarding } from './onboarding';

const sugerido = { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' };
const sinPasar: PasarDemo = () => Promise.resolve({ tipo: 'listo', porRepartir: '0', conteo: { cuentas: 0, sobres: 0, categorias: 0, movimientos: 0 } });

function renderizar(alSaltar?: () => void) {
  render(
    <Onboarding
      periodoSugerido={sugerido}
      hoy="2026-12-14"
      pasar={sinPasar}
      estadoInicial={{ ...ESTADO_INICIAL_DE_ONBOARDING, paso: 'periodo' }}
      {...(alSaltar === undefined ? {} : { alSaltar })}
    />,
  );
}

describe('Saltar el tutorial', () => {
  it('pide confirmación y solo salta al decir Sí, saltar', async () => {
    const alSaltar = vi.fn();
    renderizar(alSaltar);
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }));
    const hoja = screen.getByRole('dialog', { name: '¿Saltar el tutorial?' });
    expect(within(hoja).getByText('Puedes verlo después en Configuración.')).toBeDefined();
    await userEvent.click(within(hoja).getByRole('button', { name: 'Sí, saltar' }));
    expect(alSaltar).toHaveBeenCalledTimes(1);
  });

  it('Seguir con el tutorial cierra la hoja y te deja en el mismo paso', async () => {
    const alSaltar = vi.fn();
    renderizar(alSaltar);
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Seguir con el tutorial' }));
    expect(screen.queryByRole('dialog', { name: '¿Saltar el tutorial?' })).toBeNull();
    expect(screen.getByRole('heading', { name: '¿Qué fechas vas a planear?' })).toBeDefined();
    expect(alSaltar).not.toHaveBeenCalled();
  });

  it('sin forma de saltar no aparece el botón', () => {
    renderizar();
    expect(screen.queryByRole('button', { name: 'Saltar' })).toBeNull();
  });
});
