import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { esquemaDelResumen } from '../esquemas/resumen';
import { pantallaDelInicio } from '../servicios/pantalla-del-inicio';
import { AVISOS_DE_PRUEBA, resumenEnJson } from '../servicios/resumen-de-prueba';
import { Inicio } from './inicio';

vi.mock('@/funcionalidades/autenticacion/acciones/iniciar-sesion', () => ({ cerrarSesion: vi.fn() }));

function pintar(cambios: Record<string, unknown> = {}) {
  const pantalla = pantallaDelInicio(esquemaDelResumen.parse(resumenEnJson(cambios)));
  return render(
    <ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>
      <Inicio pantalla={pantalla} />
    </ProveedorDeSesion>,
  );
}

describe('Inicio', () => {
  it('muestra el periodo con los días que quedan y lo que tienes', () => {
    pintar();
    expect(screen.getByRole('link', { name: /Ver detalle del periodo Diciembre 2026, quedan 12 días/ })).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Tienes' }).parentElement?.textContent).toContain('$9,100.00');
    expect(screen.getByText('$13,300')).toBeDefined();
    expect(screen.getByText('−$4,200')).toBeDefined();
  });

  it('sin pendientes dice que todo está en orden y no pinta el bloque de avisos', () => {
    pintar();
    expect(screen.getByText('Todo en orden')).toBeDefined();
    expect(screen.getByText('Tu dinero tiene sobre y no hay pendientes.')).toBeDefined();
    expect(screen.queryByRole('heading', { name: /Avisos/ })).toBeNull();
  });

  it('con más de 3 avisos enseña 3 y el botón Ver más despliega el resto y regresa con Ver menos', async () => {
    const usuario = userEvent.setup();
    pintar({ porRepartir: '185000', avisos: AVISOS_DE_PRUEBA });
    expect(within(screen.getByRole('region', { name: /Avisos/ })).getAllByRole('listitem')).toHaveLength(3);
    await usuario.click(screen.getByRole('button', { name: 'Ver 2 más' }));
    expect(screen.getByRole('link', { name: 'Ya me pagó: Sofi te debe $450' })).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Ver menos' }));
    expect(screen.queryByRole('link', { name: 'Ya me pagó: Sofi te debe $450' })).toBeNull();
  });

  it('cada aviso lleva a su pantalla con su acción', () => {
    pintar({ porRepartir: '185000' });
    expect(screen.getByRole('link', { name: 'Repartir: Tienes $1,850 sin sobre' }).getAttribute('href')).toBe('/repartir');
  });

  it('sin movimientos dice que se registra con el botón + y no pone otro botón', () => {
    pintar({ ultimosMovimientos: [] });
    expect(screen.getByText('Aún no hay movimientos')).toBeDefined();
    expect(screen.getByText('Toca el botón + de abajo para registrar tu primer gasto o ingreso.')).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Ver todos' })).toBeNull();
  });

  it('cada movimiento dice su categoría, cuenta y cuándo fue', () => {
    pintar();
    expect(screen.getByText('Despensa · BBVA débito · hoy')).toBeDefined();
    expect(screen.getByText('Ingreso · BBVA débito · 15 dic')).toBeDefined();
    expect(screen.getByText('−$1,200')).toBeDefined();
    expect(screen.getByText('+$15,000')).toBeDefined();
  });

  it('con el periodo terminado pinta la tarjeta para cerrarlo en lugar de los avisos', () => {
    pintar({ periodo: { ...(resumenEnJson().periodo as object), estado: 'terminado', diasQueQuedan: 0, sobrante: '259000' }, avisos: AVISOS_DE_PRUEBA });
    expect(screen.getByRole('heading', { name: 'Tu periodo de diciembre ya terminó' })).toBeDefined();
    expect(screen.getByText(/Te sobraron \$2,590 en tus sobres/)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Cerrar diciembre' }).getAttribute('href')).toBe('/periodo/cerrar');
    expect(screen.queryByRole('heading', { name: /Avisos/ })).toBeNull();
  });

  it('el avatar abre el panel de perfil con tu correo, Ver mi perfil, las opciones y Cerrar sesión', async () => {
    const usuario = userEvent.setup();
    pintar();
    await usuario.click(screen.getByRole('button', { name: 'Abrir tu perfil y el menú' }));
    expect(screen.getByRole('dialog', { name: 'Tu perfil y menú' })).toBeDefined();
    expect(screen.getByText('angel@correo.com')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Ver mi perfil' })).toBeDefined();
    expect(within(screen.getByRole('navigation', { name: 'Más opciones' })).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      'Categorías',
      'Personas',
      'Periodos anteriores',
      'Configuración',
    ]);
    expect(screen.getByRole('link', { name: 'Periodos anteriores' }).getAttribute('href')).toBe('/perfil/periodos');
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeDefined();
  });
});
