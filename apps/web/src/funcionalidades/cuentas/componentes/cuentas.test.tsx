import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { esquemaDeCuentas } from '../esquemas/cuentas';
import { type AccionesDeCuentas, ProveedorDeCuentas } from '../hooks/acciones-de-cuentas';
import { CUENTAS_EN_JSON } from '../servicios/cuentas-de-prueba';
import { detalleDeCuenta } from '../servicios/detalle-de-cuenta';
import { pantallaDeCuentas } from '../servicios/pantalla-de-cuentas';
import { CuentasArchivadas } from './cuentas-archivadas';
import { DetalleDeCuenta } from './detalle-de-cuenta';
import { EditarCuenta } from './editar-cuenta';
import { FormularioDeCuentaNueva } from './formulario-de-cuenta-nueva';
import { ListaDeCuentas } from './lista-de-cuentas';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/funcionalidades/autenticacion/acciones/iniciar-sesion', () => ({ cerrarSesion: vi.fn() }));

const cuentas = esquemaDeCuentas.parse(CUENTAS_EN_JSON);

beforeEach(() => {
  vi.clearAllMocks();
});

function pintar(contenido: ReactNode, cambios: Partial<AccionesDeCuentas> = {}) {
  const acciones = {
    crear: vi.fn<AccionesDeCuentas['crear']>(() => Promise.resolve({ tipo: 'listo' as const, id: 'c-nueva', avisoDelSaldo: null })),
    guardar: vi.fn<AccionesDeCuentas['guardar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    eliminar: vi.fn<AccionesDeCuentas['eliminar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    archivar: vi.fn<AccionesDeCuentas['archivar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    reactivar: vi.fn<AccionesDeCuentas['reactivar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    nuevaClave: vi.fn(() => 'k1'),
    ...cambios,
  };
  render(
    <ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>
      <ProveedorDeCuentas acciones={acciones}>{contenido}</ProveedorDeCuentas>
    </ProveedorDeSesion>,
  );
  return { acciones, usuario: userEvent.setup() };
}

describe('Lista de cuentas', () => {
  it('enseña lo que tienes hoy, los cuatro grupos y cada cuenta lleva a su detalle', () => {
    pintar(<ListaDeCuentas pantalla={pantallaDeCuentas(cuentas)} />);
    expect(within(screen.getByRole('region', { name: 'Tienes hoy' })).getByText('$9,100.00')).toBeDefined();
    for (const grupo of ['Efectivo y débito', 'Tarjetas de crédito', 'Personas', 'De dónde te llega dinero']) {
      expect(screen.getByRole('region', { name: grupo })).toBeDefined();
    }
    expect(screen.getByRole('link', { name: /Sofi/ }).getAttribute('href')).toBe('/cuentas/c-sofi');
    expect(screen.getByRole('link', { name: 'Nueva cuenta en Personas' }).getAttribute('href')).toBe('/cuentas/nueva?tipo=persona');
  });

  it('sin cuentas invita a agregar la primera', () => {
    pintar(<ListaDeCuentas pantalla={pantallaDeCuentas([])} />);
    expect(screen.getByText('Aún no tienes cuentas')).toBeDefined();
    expect(screen.getByRole('link', { name: '+ Agregar mi primera cuenta' }).getAttribute('href')).toBe('/cuentas/nueva');
  });
});

describe('Detalle de cuenta', () => {
  it('sin movimientos lo dice y deja editar la cuenta', () => {
    const cuenta = cuentas.find((fila) => fila.id === 'c-cartera');
    if (cuenta === undefined) {
      throw new TypeError('falta la cartera');
    }
    pintar(<DetalleDeCuenta detalle={detalleDeCuenta({ ...cuenta, tipo: 'efectivo' }, [], '2026-12-19')} />);
    expect(screen.getByRole('heading', { name: 'Efectivo' })).toBeDefined();
    expect(screen.getByText('Sin movimientos')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Editar' }).getAttribute('href')).toBe('/cuentas/c-cartera/editar');
  });
});

describe('Nueva cuenta', () => {
  it('no trae ningún tipo elegido y pide elegirlo antes de crear', async () => {
    const { acciones, usuario } = pintar(<FormularioDeCuentaNueva />);
    expect(screen.getAllByRole<HTMLInputElement>('radio').some((opcion) => opcion.checked)).toBe(false);
    expect(screen.queryByRole('textbox', { name: 'Nombre' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByRole('alert').textContent).toContain('Elige qué tipo de cuenta es.');
    expect(acciones.crear).not.toHaveBeenCalled();
  });

  it('una tarjeta se crea con sus días, su emoji y lo que debes como saldo negativo, y abre su detalle', async () => {
    const { acciones, usuario } = pintar(<FormularioDeCuentaNueva />);
    await usuario.click(screen.getByRole('radio', { name: 'Tarjeta de crédito' }));
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Azul');
    await usuario.type(screen.getByRole('textbox', { name: 'Día de corte' }), '3');
    await usuario.type(screen.getByRole('textbox', { name: 'Día límite de pago' }), '23');
    await usuario.type(screen.getByRole('textbox', { name: 'Lo que debes hoy (opcional)' }), '4,200');
    await usuario.click(screen.getByRole('radio', { name: '💳' }));
    await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(acciones.crear).toHaveBeenCalledWith({ tipo: 'tarjeta', nombre: 'Azul', icono: '💳', diaDeCorte: 3, diaLimite: 23, saldoInicial: '-420000' }, 'k1');
    expect(router.replace).toHaveBeenCalledWith('/cuentas/c-nueva');
  });

  it('una persona llega con su tipo desde "+ Nueva", y "Le debo" guarda el saldo en negativo', async () => {
    const { acciones, usuario } = pintar(<FormularioDeCuentaNueva tipoInicial="persona" />);
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Ian');
    await usuario.click(screen.getByRole('radio', { name: 'Le debo' }));
    await usuario.type(screen.getByRole('textbox', { name: 'Cuánto' }), '300');
    await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(acciones.crear).toHaveBeenCalledWith({ tipo: 'persona', nombre: 'Ian', icono: null, diaDeCorte: null, diaLimite: null, saldoInicial: '-30000' }, 'k1');
  });

  it('si el back no deja crearla enseña el motivo y no se va de la pantalla', async () => {
    const { usuario } = pintar(<FormularioDeCuentaNueva tipoInicial="efectivo" />, {
      crear: () => Promise.resolve({ tipo: 'error', mensaje: 'Ya tienes una cuenta con ese nombre.' }),
    });
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'BBVA');
    await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByText('Ya tienes una cuenta con ese nombre.')).toBeDefined();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('Editar cuenta', () => {
  const azul = { id: 'c-azul', tipo: 'tarjeta' as const, nombre: 'Azul', icono: null, diaDeCorte: 3, diaLimite: 23 };

  it('guarda nombre y días de la tarjeta y regresa al detalle', async () => {
    const { acciones, usuario } = pintar(<EditarCuenta cuenta={azul} />);
    const corte = screen.getByRole('textbox', { name: 'Día de corte' });
    await usuario.clear(corte);
    await usuario.type(corte, '5');
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(acciones.guardar).toHaveBeenCalledWith('c-azul', { nombre: 'Azul', icono: null, dias: { diaDeCorte: 5, diaLimite: 23 } });
    expect(router.replace).toHaveBeenCalledWith('/cuentas/c-azul');
  });

  it('eliminar una cuenta con movimientos ofrece archivarla en la misma hoja', async () => {
    const { acciones, usuario } = pintar(<EditarCuenta cuenta={azul} />, { eliminar: vi.fn(() => Promise.resolve({ tipo: 'tiene_movimientos' as const })) });
    await usuario.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));
    await usuario.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    expect(await screen.findByText('Azul tiene movimientos')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Archivar en su lugar' }));
    expect(acciones.archivar).toHaveBeenCalledWith('c-azul');
    expect(router.replace).toHaveBeenCalledWith('/cuentas');
  });
});

describe('Cuentas archivadas', () => {
  it('lista las archivadas y Reactivar manda reactivar esa cuenta', async () => {
    const vieja = cuentas.find((fila) => fila.id === 'c-vieja');
    if (vieja === undefined) {
      throw new TypeError('falta la cuenta vieja');
    }
    const { acciones, usuario } = pintar(<CuentasArchivadas cuentas={[{ ...vieja, tipo: 'efectivo' }]} />);
    await usuario.click(screen.getByRole('button', { name: 'Reactivar Cuenta vieja' }));
    expect(acciones.reactivar).toHaveBeenCalledWith('c-vieja');
  });

  it('sin archivadas lo dice', () => {
    pintar(<CuentasArchivadas cuentas={[]} />);
    expect(screen.getByText('No tienes cuentas archivadas.')).toBeDefined();
  });
});
