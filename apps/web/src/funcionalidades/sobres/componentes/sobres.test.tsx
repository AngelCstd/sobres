import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { centavos } from '@presupuestos/dominio/dinero';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { ProveedorDelAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import { AvisoDeListo } from '@/funcionalidades/registro/componentes/aviso-de-listo';
import { esquemaDeMovimientosDelSobre, esquemaDeSobres, esquemaDeTarjetas } from '../esquemas/sobres';
import { type AccionesDeSobres, ProveedorDeSobres } from '../hooks/acciones-de-sobres';
import { detalleDelSobre } from '../servicios/detalle-del-sobre';
import { opcionesParaMover } from '../servicios/opciones-de-sobres';
import { pantallaDeSobres } from '../servicios/pantalla-de-sobres';
import { MOVIMIENTOS_EN_JSON, SOBRES_EN_JSON, TARJETAS_EN_JSON } from '../servicios/sobres-de-prueba';
import { DetalleDeSobre } from './detalle-de-sobre';
import { ListaDeSobres } from './lista-de-sobres';
import { Repartir } from './repartir';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/funcionalidades/autenticacion/acciones/iniciar-sesion', () => ({ cerrarSesion: vi.fn() }));

const sobres = esquemaDeSobres.parse(SOBRES_EN_JSON);
const SIN_SOBRE = centavos(185000n);

beforeEach(() => {
  vi.clearAllMocks();
});

function pintar(contenido: ReactNode) {
  const acciones = {
    asignar: vi.fn<AccionesDeSobres['asignar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    mover: vi.fn<AccionesDeSobres['mover']>(() => Promise.resolve({ tipo: 'listo' as const })),
    nuevaClave: vi.fn(() => 'k1'),
  };
  render(
    <ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>
      <ProveedorDelAvisoDeListo deshacer={vi.fn()}>
        <ProveedorDeSobres acciones={acciones}>{contenido}</ProveedorDeSobres>
        <AvisoDeListo />
      </ProveedorDelAvisoDeListo>
    </ProveedorDeSesion>,
  );
  return { acciones, usuario: userEvent.setup() };
}

function detalle(id: string) {
  const fila = sobres.find((sobre) => sobre.sobre.id === id);
  if (fila === undefined) {
    throw new TypeError(id);
  }
  return detalleDelSobre(fila, id === 's-comida' ? esquemaDeMovimientosDelSobre.parse(MOVIMIENTOS_EN_JSON) : [], '2026-12-19');
}

describe('Lista de sobres', () => {
  it('enseña lo que tienes sin sobre con Repartir, las tres secciones y cada sobre lleva a su detalle', () => {
    pintar(<ListaDeSobres pantalla={pantallaDeSobres(sobres, esquemaDeTarjetas.parse(TARJETAS_EN_JSON))} />);
    expect(within(screen.getByRole('region', { name: 'Por repartir' })).getByText('$1,850')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Repartir' }).getAttribute('href')).toBe('/repartir');
    expect(screen.getByRole('region', { name: 'Para gastar' })).toBeDefined();
    expect(screen.getByRole('region', { name: 'Para ahorrar' })).toBeDefined();
    expect(screen.getByText('Debes $4,200 del corte')).toBeDefined();
    expect(screen.getByRole('link', { name: /Comida/ }).getAttribute('href')).toBe('/sobres/s-comida');
    expect(screen.getByRole('img', { name: 'Metiste 100% de la meta y gastaste 96%' })).toBeDefined();
  });

  it('sin sobres invita a crear el primero', () => {
    pintar(<ListaDeSobres pantalla={pantallaDeSobres([], [])} />);
    expect(screen.getByText('Aún no tienes sobres')).toBeDefined();
    expect(screen.getByRole('link', { name: '+ Crear mi primer sobre' }).getAttribute('href')).toBe('/sobres/nuevo');
  });
});

describe('Detalle de sobre', () => {
  it('un sobre de gasto enseña libre, datos y movimientos por día', () => {
    pintar(<DetalleDeSobre detalle={detalle('s-comida')} opciones={opcionesParaMover(sobres)} sinSobre={SIN_SOBRE} />);
    expect(screen.getByRole('heading', { name: 'Comida' })).toBeDefined();
    expect(screen.getByText('Libre para gastar')).toBeDefined();
    expect(screen.getByText('Hoy')).toBeDefined();
    expect(screen.getByText('Tacos con Ian')).toBeDefined();
  });

  it('Agregar dinero propone lo que falta, dice de dónde sale y al guardar avisa Listo', async () => {
    const { acciones, usuario } = pintar(<DetalleDeSobre detalle={detalle('s-comida')} opciones={opcionesParaMover(sobres)} sinSobre={SIN_SOBRE} />);
    await usuario.click(screen.getByRole('button', { name: 'Agregar dinero' }));
    const hoja = screen.getByRole('dialog', { name: 'Agregar a Comida' });
    expect(hoja.textContent).toContain('Sale de lo que tienes sin sobre: $1,850.');
    await usuario.click(within(hoja).getByRole('button', { name: 'Agregar $1,500' }));
    expect(acciones.asignar).toHaveBeenCalledWith([{ sobreId: 's-comida', montoCentavos: '150000' }], 'k1');
    expect(await screen.findByText('Listo, agregaste $1,500 a Comida')).toBeDefined();
  });

  it('Mover no deja sacar más de lo libre del sobre de origen y llega con este sobre como destino', async () => {
    const { acciones, usuario } = pintar(<DetalleDeSobre detalle={detalle('s-comida')} opciones={opcionesParaMover(sobres)} sinSobre={SIN_SOBRE} />);
    await usuario.click(screen.getByRole('button', { name: 'Mover' }));
    const hoja = screen.getByRole('dialog', { name: 'Mover dinero' });
    expect(within(hoja).getByText('🍜 Comida · libres $1,000')).toBeDefined();
    await usuario.type(within(hoja).getByLabelText('¿Cuánto mueves?'), '300');
    await usuario.click(within(hoja).getByRole('button', { name: /^De / }));
    await usuario.click(within(screen.getByRole('dialog', { name: 'De' })).getByRole('button', { name: /Súper/ }));
    expect(screen.getByText('Súper solo tiene $120 libres.')).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Mover $300' }).disabled).toBe(true);
    expect(acciones.mover).not.toHaveBeenCalled();
  });

  it('Mover deja quitarle dinero a un sobre regresándolo a Por repartir', async () => {
    const { acciones, usuario } = pintar(<DetalleDeSobre detalle={detalle('s-comida')} opciones={opcionesParaMover(sobres)} sinSobre={SIN_SOBRE} />);
    await usuario.click(screen.getByRole('button', { name: 'Mover' }));
    const hoja = screen.getByRole('dialog', { name: 'Mover dinero' });
    await usuario.type(within(hoja).getByLabelText('¿Cuánto mueves?'), '200');
    await usuario.click(within(hoja).getByRole('button', { name: /^De / }));
    await usuario.click(within(screen.getByRole('dialog', { name: 'De' })).getByRole('button', { name: /Comida/ }));
    await usuario.click(within(hoja).getByRole('button', { name: /^A / }));
    await usuario.click(within(screen.getByRole('dialog', { name: 'A' })).getByRole('button', { name: /Por repartir/ }));
    await usuario.click(within(hoja).getByRole('button', { name: 'Mover $200' }));
    expect(acciones.mover).toHaveBeenCalledWith({ origenId: 's-comida', destinoId: 's-pr', montoCentavos: '20000' }, 'k1');
  });

  it('un sobre vacío invita a agregarle lo que le falta', () => {
    pintar(<DetalleDeSobre detalle={detalle('s-internet')} opciones={opcionesParaMover(sobres)} sinSobre={SIN_SOBRE} />);
    expect(screen.getByText('Este sobre está vacío')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Agregar $600' })).toBeDefined();
  });
});

describe('Repartir', () => {
  it('llenar en orden reparte lo que tienes y al confirmar manda una asignación por sobre', async () => {
    const { acciones, usuario } = pintar(<Repartir sobres={sobres} />);
    expect(screen.getByText('Te quedan por repartir')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Llenar lo que falta en orden' }));
    await usuario.click(screen.getByRole('button', { name: 'Listo, repartir $1,850' }));
    expect(acciones.asignar).toHaveBeenCalledWith(
      [
        { sobreId: 's-comida', montoCentavos: '150000' },
        { sobreId: 's-internet', montoCentavos: '35000' },
      ],
      'k1',
    );
  });

  it('si repartes de más avisa cuánto te pasaste y no deja confirmar', async () => {
    const { usuario } = pintar(<Repartir sobres={sobres} />);
    await usuario.type(screen.getByLabelText('Cuánto le pones a Comida'), '2,100');
    expect(screen.getByText('Te pasaste por')).toBeDefined();
    expect(screen.getByText('Solo tienes $1,850 sin sobre. Baja algún sobre.')).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Listo, repartir $2,100' }).disabled).toBe(true);
  });
});
