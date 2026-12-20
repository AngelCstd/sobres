import { centavos } from '@presupuestos/dominio/dinero';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { esquemaDeSobres } from '../esquemas/sobres';
import { type EdicionDeSobres, ProveedorDeEdicionDeSobres } from '../hooks/edicion-de-sobres';
import { crearSobre, guardarSobre } from '../servicios/guardar-sobres';
import { opcionesParaMover } from '../servicios/opciones-de-sobres';
import { pantallaDeSobres } from '../servicios/pantalla-de-sobres';
import { SOBRES_EN_JSON } from '../servicios/sobres-de-prueba';
import { FilaDeSobre } from './fila-de-sobre';
import { EditarSobre, FormularioDeSobreNuevo } from './formularios-de-sobre';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const IA = {
  sobre: { id: 's-ia', tipo: 'gasto', nombre: 'IA', montoObjetivo: '80000', cuentaTarjetaId: null, icono: '🤖', descripcion: 'Claude, Antigravity' },
  estado: { tipo: 'gasto', asignado: '80000', gastado: '0', falta: '0', disponible: '80000' },
};

function pintar(contenido: ReactElement) {
  const acciones: EdicionDeSobres = {
    crear: vi.fn<EdicionDeSobres['crear']>(() => Promise.resolve({ tipo: 'listo' as const, id: 's-ia' })),
    guardar: vi.fn<EdicionDeSobres['guardar']>(() => Promise.resolve({ tipo: 'listo' as const })),
    eliminar: vi.fn(),
    archivar: vi.fn(),
  };
  render(<ProveedorDeEdicionDeSobres acciones={acciones}>{contenido}</ProveedorDeEdicionDeSobres>);
  return { acciones, usuario: userEvent.setup() };
}

function api() {
  const pedidos: PedidoALaApi[] = [];
  return {
    pedidos,
    enviar: (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      return Promise.resolve({ ok: true, datos: { id: 's-ia' } });
    },
  };
}

describe('Descripción del sobre', () => {
  it('los sobres se leen aunque el back todavía no mande descripción', () => {
    const [porRepartir] = esquemaDeSobres.parse(SOBRES_EN_JSON);
    expect(porRepartir?.sobre.descripcion).toBeNull();
    expect(esquemaDeSobres.parse([IA])[0]?.sobre.descripcion).toBe('Claude, Antigravity');
  });

  it('crear un sobre manda la descripción sin espacios de los lados y enseña cuántas letras llevas', async () => {
    const { acciones, usuario } = pintar(<FormularioDeSobreNuevo />);
    await usuario.click(screen.getByRole('radio', { name: /Para gastar/ }));
    await usuario.type(screen.getByRole('textbox', { name: 'Nombre' }), 'IA');
    await usuario.type(screen.getByRole('textbox', { name: 'Descripción (opcional)' }), '  Claude, Antigravity ');
    expect(screen.getByText('22/500')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Crear sobre' }));
    expect(acciones.crear).toHaveBeenCalledWith({ tipo: 'gasto', nombre: 'IA', metaCentavos: '0', icono: null, descripcion: 'Claude, Antigravity' });
  });

  it('editar trae la descripción y, si la borras, manda null', async () => {
    const { acciones, usuario } = pintar(<EditarSobre sobre={{ id: 's-ia', tipo: 'gasto', nombre: 'IA', meta: '800.00', icono: null, descripcion: 'Claude, Antigravity' }} />);
    const campo = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Descripción (opcional)' });
    expect(campo.value).toBe('Claude, Antigravity');
    await usuario.clear(campo);
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(acciones.guardar).toHaveBeenCalledWith('s-ia', { nombre: 'IA', metaCentavos: '80000', icono: null, descripcion: null });
  });

  it('editar sin tocar la descripción no la manda', async () => {
    const { acciones, usuario } = pintar(<EditarSobre sobre={{ id: 's-ia', tipo: 'gasto', nombre: 'IA', meta: '800.00', icono: null, descripcion: 'Claude, Antigravity' }} />);
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(acciones.guardar).toHaveBeenCalledWith('s-ia', { nombre: 'IA', metaCentavos: '80000', icono: null });
  });

  it('al back, crear solo manda descripción si hay, y editar manda null para quitarla', async () => {
    const conexion = api();
    await crearSobre(conexion.enviar, { tipo: 'gasto', nombre: 'Súper', metaCentavos: centavos(0n), icono: null, descripcion: null });
    await guardarSobre(conexion.enviar, 's-ia', { nombre: 'IA', metaCentavos: centavos(0n), icono: null, descripcion: null });
    expect(conexion.pedidos.map((pedido) => pedido.cuerpo)).toEqual([
      { nombre: 'Súper', tipo: 'gasto', metaCentavos: '0', icono: null },
      { nombre: 'IA', metaCentavos: '0', icono: null, descripcion: null },
    ]);
  });

  it('la lista enseña la descripción bajo el nombre y los selectores la traen como nota', () => {
    const sobres = esquemaDeSobres.parse([IA]);
    const [fila] = pantallaDeSobres(sobres, []).paraGastar;
    if (fila === undefined) {
      throw new Error('Falta la fila del sobre');
    }
    render(
      <ul>
        <FilaDeSobre fila={fila} />
      </ul>,
    );
    expect(screen.getByText('Claude, Antigravity')).toBeDefined();
    expect(opcionesParaMover(sobres)[0]).toMatchObject({ titulo: 'IA', nota: 'Claude, Antigravity' });
  });
});
