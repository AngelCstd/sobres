import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { type AccionesDeCuentas, ProveedorDeCuentas } from '../hooks/acciones-de-cuentas';
import { EditarCuenta } from './editar-cuenta';
import { FormularioDeCuentaNueva } from './formulario-de-cuenta-nueva';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  vi.clearAllMocks();
});

function pintar(contenido: ReactNode) {
  const acciones: AccionesDeCuentas = {
    crear: vi.fn<AccionesDeCuentas['crear']>(() => Promise.resolve({ tipo: 'listo' as const, id: 'c-gbm', avisoDelSaldo: null })),
    guardar: vi.fn<AccionesDeCuentas['guardar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    eliminar: vi.fn(),
    archivar: vi.fn(),
    reactivar: vi.fn(),
    nuevaClave: vi.fn(() => 'k1'),
  };
  render(
    <ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>
      <ProveedorDeCuentas acciones={acciones}>{contenido}</ProveedorDeCuentas>
    </ProveedorDeSesion>,
  );
  return { acciones, usuario: userEvent.setup() };
}

describe('Cuentas de inversión y ocultas', () => {
  it('crea una inversión con su saldo y "Ocultar en inicio", que empieza sin marcar', async () => {
    const { acciones, usuario } = pintar(<FormularioDeCuentaNueva />);
    await usuario.click(screen.getByRole('radio', { name: 'Inversión' }));
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'GBM');
    await usuario.type(screen.getByRole('textbox', { name: 'Cuánto tiene hoy' }), '10,000');
    const ocultar = screen.getByRole<HTMLInputElement>('checkbox', { name: /Ocultar en inicio/ });
    expect(ocultar.checked).toBe(false);
    await usuario.click(ocultar);
    await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(acciones.crear).toHaveBeenCalledWith({ tipo: 'inversion', nombre: 'GBM', icono: null, oculta: true, diaDeCorte: null, diaLimite: null, saldoInicial: '1000000' }, 'k1');
  });

  it('una persona no ofrece ocultarse en inicio', async () => {
    const { usuario } = pintar(<FormularioDeCuentaNueva />);
    await usuario.click(screen.getByRole('radio', { name: 'Persona' }));
    expect(screen.queryByRole('checkbox', { name: /Ocultar en inicio/ })).toBeNull();
  });

  it('al editar, marcar "Ocultar en inicio" manda oculta y quitarla también', async () => {
    const gbm = { id: 'c-gbm', tipo: 'inversion' as const, nombre: 'GBM', icono: null, diaDeCorte: null, diaLimite: null, oculta: true };
    const { acciones, usuario } = pintar(<EditarCuenta cuenta={gbm} />);
    await usuario.click(screen.getByRole('checkbox', { name: /Ocultar en inicio/ }));
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(acciones.guardar).toHaveBeenCalledWith('c-gbm', { nombre: 'GBM', icono: null, dias: null, oculta: false });
  });
});
