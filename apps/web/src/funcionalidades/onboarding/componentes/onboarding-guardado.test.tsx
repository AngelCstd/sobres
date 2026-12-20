import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import type { PasarDemo } from '../hooks/use-pasar-a-mi-cuenta';
import { OnboardingGuardado } from './onboarding-guardado';

const sugerido = { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' };
const CLAVE = 'presupuestos:onboarding:prueba';

function montar(pasar: PasarDemo = vi.fn<PasarDemo>()) {
  return render(
    <ProveedorDeSesion sesion={{ usuarioId: 'prueba', correo: 'prueba@ejemplo.com' }}>
      <OnboardingGuardado periodoSugerido={sugerido} hoy="2026-12-14" pasar={pasar} />
    </ProveedorDeSesion>,
  );
}

async function llegarALasCuentasConUna() {
  await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Empezar a planear' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Efectivo o débito' }));
  await userEvent.type(screen.getByLabelText('Nombre'), 'BBVA débito');
  await userEvent.click(screen.getByRole('button', { name: 'Agregar cuenta' }));
}

afterEach(() => {
  localStorage.clear();
});

describe('OnboardingGuardado', () => {
  it('al volver a entrar sigue en cuentas con lo capturado y avisa que se retomó', async () => {
    const primera = montar();
    await llegarALasCuentasConUna();
    primera.unmount();

    montar();

    expect(screen.getByRole('heading', { name: 'Nueva cuenta' })).toBeDefined();
    expect(screen.getByText('BBVA débito')).toBeDefined();
    expect(screen.getByText('Seguimos donde te quedaste.')).toBeDefined();
  });

  it('sin nada guardado empieza en la bienvenida y sin aviso', () => {
    montar();

    expect(screen.getByRole('heading', { name: 'Vamos paso a paso' })).toBeDefined();
    expect(screen.queryByText('Seguimos donde te quedaste.')).toBeNull();
  });

  it('Empezar desde cero borra lo guardado y regresa a la bienvenida', async () => {
    const primera = montar();
    await llegarALasCuentasConUna();
    primera.unmount();
    localStorage.setItem(CLAVE, (localStorage.getItem(CLAVE) ?? '').replace('"paso":"cuenta"', '"paso":"resumen"'));
    montar();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar desde cero' }));

    expect(screen.getByRole('heading', { name: 'Vamos paso a paso' })).toBeDefined();
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  it('al pasar el demo con éxito borra lo guardado', async () => {
    const pasar = vi.fn<PasarDemo>(() =>
      Promise.resolve({ tipo: 'listo', porRepartir: '0', conteo: { cuentas: 1, sobres: 0, categorias: 0, movimientos: 0 } }),
    );
    const primera = montar();
    await llegarALasCuentasConUna();
    primera.unmount();
    localStorage.setItem(CLAVE, (localStorage.getItem(CLAVE) ?? '').replace('"paso":"cuenta"', '"paso":"resumen"'));
    montar(pasar);
    await userEvent.click(screen.getByRole('button', { name: /^Pasar \d+ cosas? a mi cuenta$/ }));

    expect(pasar).toHaveBeenCalled();
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });
});
