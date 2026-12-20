import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { type AccionesDelRegistro, ProveedorDelRegistro } from '@/funcionalidades/registro/hooks/acciones-del-registro';
import { esquemaDePagina, esquemaDeTransaccion } from '../esquemas/historial';
import { type AccionesDelHistorial, ProveedorDelHistorial } from '../hooks/acciones-del-historial';
import { detalleDelMovimiento } from '../servicios/detalle-del-movimiento';
import { PAGINA_EN_JSON, TACOS_EN_JSON } from '../servicios/historial-de-prueba';
import { DetalleDelMovimiento } from './detalle-del-movimiento';
import { Historial } from './historial';

const router = {
  back: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  push: vi.fn(),
};
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/funcionalidades/autenticacion/acciones/iniciar-sesion', () => ({
  cerrarSesion: vi.fn(),
}));

const pagina = esquemaDePagina.parse(PAGINA_EN_JSON);
const primera = { filas: pagina.movimientos, siguiente: pagina.siguiente };

beforeEach(() => {
  vi.clearAllMocks();
});

function pintar(contenido: ReactNode, cambios: Partial<AccionesDelHistorial> = {}, registro: Partial<AccionesDelRegistro> = {}) {
  const acciones = {
    cargarMas: vi.fn<AccionesDelHistorial['cargarMas']>(() =>
      Promise.resolve({
        tipo: 'listo' as const,
        pagina: { filas: [], siguiente: null },
      }),
    ),
    corregir: vi.fn<AccionesDelHistorial['corregir']>(() => Promise.resolve({ tipo: 'listo' as const, transaccionId: 't-nuevo' })),
    ...cambios,
  };
  const delRegistro = {
    registrar: vi.fn<AccionesDelRegistro['registrar']>(),
    deshacer: vi.fn<AccionesDelRegistro['deshacer']>(() => Promise.resolve({ tipo: 'listo' as const })),
    crearCuenta: vi.fn<AccionesDelRegistro['crearCuenta']>(),
    nuevaClave: vi.fn(() => 'k1'),
    ...registro,
  };
  render(
    <ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>
      <ProveedorDelRegistro acciones={delRegistro}>
        <ProveedorDelHistorial acciones={acciones}>{contenido}</ProveedorDelHistorial>
      </ProveedorDelRegistro>
    </ProveedorDeSesion>,
  );
  return { acciones, delRegistro, usuario: userEvent.setup() };
}

describe('Historial', () => {
  it('enseña los días con sus movimientos enlazados al detalle y marca la pastilla del filtro activo', () => {
    pintar(<Historial primera={primera} filtro={{ tipo: 'gasto', buscar: '' }} hoy="2026-12-19" />);
    const hoy = screen.getByRole('region', { name: 'Hoy' });
    expect(
      within(hoy)
        .getByRole('link', { name: /Súper Chedraui/ })
        .getAttribute('href'),
    ).toBe('/historial/t-super');
    expect(screen.getByRole('link', { name: 'Gastos' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Sobres' }).getAttribute('href')).toBe('/historial?tipo=sobres');
  });

  it('"Cargar más" pide la siguiente página con el cursor y la agrega abajo', async () => {
    const otra = esquemaDePagina.parse({
      movimientos: [
        {
          ...PAGINA_EN_JSON.movimientos[1],
          id: 't-viejo',
          fecha: '2026-12-01',
          descripcion: 'Renta',
        },
      ],
      siguiente: null,
    });
    const { acciones, usuario } = pintar(<Historial primera={primera} filtro={{ tipo: null, buscar: '' }} hoy="2026-12-19" />, {
      cargarMas: vi.fn<AccionesDelHistorial['cargarMas']>(() =>
        Promise.resolve({
          tipo: 'listo' as const,
          pagina: { filas: otra.movimientos, siguiente: null },
        }),
      ),
    });
    await usuario.click(screen.getByRole('button', { name: 'Cargar más' }));
    expect(acciones.cargarMas).toHaveBeenCalledWith({ tipo: null, buscar: '' }, 'cursor-2');
    expect(await screen.findByRole('link', { name: /Renta/ })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Cargar más' })).toBeNull();
  });

  it('sin movimientos invita a registrar algo', () => {
    pintar(<Historial primera={{ filas: [], siguiente: null }} filtro={{ tipo: null, buscar: '' }} hoy="2026-12-19" />);
    expect(screen.getByText('Aún no hay movimientos')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Registrar algo' })).toBeDefined();
  });

  it('una búsqueda sin resultados dice qué no encontró y deja quitar los filtros', () => {
    pintar(<Historial primera={{ filas: [], siguiente: null }} filtro={{ tipo: 'gasto', buscar: 'farmacia' }} hoy="2026-12-19" />);
    expect(screen.getByText('No encontramos “farmacia”')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Quitar filtros' }).getAttribute('href')).toBe('/historial');
  });

  it('al escribir en el buscador cambia la URL con la búsqueda después de una pausa', async () => {
    const { usuario } = pintar(<Historial primera={primera} filtro={{ tipo: 'gasto', buscar: '' }} hoy="2026-12-19" />);
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar movimientos' }), 'súper');
    await vi.waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/historial?tipo=gasto&buscar=s%C3%BAper');
    });
  });
});

describe('Detalle del movimiento', () => {
  const tacos = esquemaDeTransaccion.parse(TACOS_EN_JSON);

  it('deshacer pregunta antes, llama a la reversa y refresca la pantalla', async () => {
    const { delRegistro, usuario } = pintar(<DetalleDelMovimiento detalle={detalleDelMovimiento(tacos, 'p-dic')} />);
    await usuario.click(screen.getByRole('button', { name: 'Deshacer movimiento' }));
    expect(delRegistro.deshacer).not.toHaveBeenCalled();
    await usuario.click(screen.getByRole('button', { name: 'Sí, deshacer' }));
    expect(delRegistro.deshacer).toHaveBeenCalledWith('t-tacos');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('si el back no deja deshacer, enseña su mensaje en la hoja', async () => {
    const { usuario } = pintar(
      <DetalleDelMovimiento detalle={detalleDelMovimiento(tacos, 'p-dic')} />,
      {},
      {
        deshacer: vi.fn<AccionesDelRegistro['deshacer']>(() =>
          Promise.resolve({
            tipo: 'error' as const,
            mensaje: 'Solo puedes cambiar movimientos del periodo abierto.',
          }),
        ),
      },
    );
    await usuario.click(screen.getByRole('button', { name: 'Deshacer movimiento' }));
    await usuario.click(screen.getByRole('button', { name: 'Sí, deshacer' }));
    expect(await screen.findByText('Solo puedes cambiar movimientos del periodo abierto.')).toBeDefined();
  });

  it('Editar lleva a la pantalla de corregir el movimiento', () => {
    pintar(<DetalleDelMovimiento detalle={detalleDelMovimiento(tacos, 'p-dic')} />);
    expect(screen.getByRole('link', { name: 'Editar' }).getAttribute('href')).toBe('/historial/t-tacos/corregir');
  });

  it('de un periodo cerrado no enseña Editar ni Deshacer y explica por qué', () => {
    pintar(<DetalleDelMovimiento detalle={detalleDelMovimiento(tacos, 'p-ene')} />);
    expect(screen.queryByRole('link', { name: 'Editar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deshacer movimiento' })).toBeNull();
    expect(screen.getByText('Este movimiento es de un periodo cerrado: ya no se puede cambiar.')).toBeDefined();
  });

  it('un movimiento corregido enlaza a cómo quedó', () => {
    pintar(<DetalleDelMovimiento detalle={detalleDelMovimiento({ ...tacos, corregidaPorId: 't-nuevo' }, 'p-dic')} />);
    expect(screen.getByRole('link', { name: 'Ver cómo quedó' }).getAttribute('href')).toBe('/historial/t-nuevo');
  });
});
