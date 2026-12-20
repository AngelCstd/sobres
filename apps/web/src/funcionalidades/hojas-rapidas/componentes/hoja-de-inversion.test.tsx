import { centavos } from '@presupuestos/dominio/dinero';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AvisoDeListo } from '@/funcionalidades/registro/componentes/aviso-de-listo';
import { ProveedorDelAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import { type AccionesRapidas, ProveedorDeHojasRapidas } from '../hooks/acciones-rapidas';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { AccionesDeLaCuenta } from './acciones-de-la-cuenta';

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));

const DATOS: DatosRapidos = {
  cuentas: [],
  sobres: [{ valor: 's-repartir', titulo: 'Por repartir', icono: '💵', detalle: 'Tienes $1,850', libre: centavos(185000n) }],
  ahorros: [
    { valor: 's-vac', titulo: 'Vacaciones', icono: '🏖️', detalle: 'Ahorrado $100', libre: centavos(10000n) },
    { valor: 's-fondo', titulo: 'Fondo', icono: '🛟', detalle: 'Ahorrado $10,000', libre: centavos(1000000n) },
  ],
  tarjetas: {},
};

function pintar() {
  const registrar = vi.fn<AccionesRapidas['registrar']>(() => Promise.resolve({ tipo: 'listo' as const, transaccionId: 't-inv' }));
  render(
    <ProveedorDelAvisoDeListo deshacer={vi.fn()}>
      <ProveedorDeHojasRapidas acciones={{ registrar, nuevaClave: () => 'k1' }}>
        <AccionesDeLaCuenta cuenta={{ id: 'c-gbm', nombre: 'GBM', tipo: 'inversion', saldo: centavos(1000000n) }} datos={DATOS} />
      </ProveedorDeHojasRapidas>
      <AvisoDeListo />
    </ProveedorDelAvisoDeListo>,
  );
  return { registrar, usuario: userEvent.setup() };
}

async function elegirSobre(usuario: ReturnType<typeof userEvent.setup>, etiqueta: RegExp, opcion: RegExp) {
  await usuario.click(screen.getByRole('button', { name: etiqueta }));
  const lista = screen.getAllByRole('dialog').at(-1);
  if (lista === undefined) {
    throw new Error('No se abrió la lista de sobres');
  }
  await usuario.click(within(lista).getByRole('button', { name: opcion }));
}

describe('Actualizar saldo de una inversión', () => {
  it('enseña lo que ganaste, pide el sobre de ahorro sin elegir ninguno y registra la ganancia', async () => {
    const { registrar, usuario } = pintar();
    await usuario.click(screen.getByRole('button', { name: 'Actualizar saldo' }));
    const hoja = screen.getByRole('dialog', { name: 'Actualizar saldo de GBM' });
    await usuario.type(within(hoja).getByRole('textbox', { name: '¿Cuánto dice GBM hoy?' }), '10530');
    expect(within(hoja).getByText('Ganaste')).toBeDefined();
    expect(within(hoja).getByText(/Rendimientos GBM/)).toBeDefined();
    const boton = within(hoja).getByRole('button', { name: 'Registrar ganancia de $530' });
    expect(boton.hasAttribute('disabled')).toBe(true);
    await elegirSobre(usuario, /¿A qué sobre entra la ganancia\?/, /Fondo/);
    await usuario.click(boton);
    expect(registrar.mock.calls[0]).toMatchObject([{ tipo: 'inversion', cuentaId: 'c-gbm', cuerpo: { saldoRealCentavos: '1053000', sobreId: 's-fondo', notas: null } }, 'k1']);
    expect(await screen.findByText('Listo, GBM quedó al día')).toBeDefined();
  });

  it('si perdiste, avisa si el sobre elegido no alcanza para la pérdida', async () => {
    const { usuario } = pintar();
    await usuario.click(screen.getByRole('button', { name: 'Actualizar saldo' }));
    const hoja = screen.getByRole('dialog', { name: 'Actualizar saldo de GBM' });
    await usuario.type(within(hoja).getByRole('textbox', { name: '¿Cuánto dice GBM hoy?' }), '9800');
    expect(within(hoja).getByText('Perdiste')).toBeDefined();
    await elegirSobre(usuario, /¿De qué sobre sale la pérdida\?/, /Vacaciones/);
    expect(within(hoja).getByRole('button', { name: 'Registrar pérdida de $200' }).hasAttribute('disabled')).toBe(true);
  });
});
