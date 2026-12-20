import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { TarjetaDeCierre } from '@/funcionalidades/inicio/componentes/tarjeta-de-cierre';
import type { ResultadoDelCierre } from '../acciones/cerrar-periodo';
import { claveDelCierre, pasosDelCierre } from '../servicios/cierre';
import { detalleDelPeriodo } from '../servicios/detalle-del-periodo';
import { DATOS_DEL_CIERRE, RESUMEN_DE_PRUEBA, SOBRES_DE_PRUEBA, VISTA_DE_PRUEBA } from '../servicios/periodos-de-prueba';
import { periodosAnteriores } from '../servicios/periodos-anteriores';
import { Cierre } from './cierre';
import { DetalleDelPeriodoVista } from './detalle-del-periodo';
import { PeriodosAnterioresVista } from './periodos-anteriores';

vi.mock('@/funcionalidades/autenticacion/acciones/iniciar-sesion', () => ({ cerrarSesion: vi.fn() }));

const CLAVE = claveDelCierre('u1');

function conSesion(contenido: React.ReactNode) {
  return render(<ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>{contenido}</ProveedorDeSesion>);
}

function pintarCierre(cerrar = vi.fn((): Promise<ResultadoDelCierre> => Promise.resolve({ tipo: 'listo', siguienteId: 'p-ene' }))) {
  conSesion(<Cierre pasos={pasosDelCierre(DATOS_DEL_CIERRE)} vista={VISTA_DE_PRUEBA} cerrar={cerrar} />);
  return { cerrar, usuario: userEvent.setup() };
}

async function siguiente(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(screen.getByRole('button', { name: 'Siguiente' }));
}

beforeEach(() => {
  localStorage.clear();
});

describe('Detalle del periodo', () => {
  it('enseña el periodo con lo que entró, lo que gastaste y en qué se fue', () => {
    conSesion(<DetalleDelPeriodoVista detalle={detalleDelPeriodo(RESUMEN_DE_PRUEBA, SOBRES_DE_PRUEBA)} />);
    expect(screen.getByRole('heading', { name: 'Diciembre 2026' })).toBeDefined();
    expect(screen.getByText('+$30,000')).toBeDefined();
    expect(screen.getByRole('region', { name: 'En qué se fue' }).textContent).toContain('quedan $650 de $1,800');
  });
});

describe('Cerrar periodo', () => {
  it('recorre los 4 pasos, no deja seguir sin decidir el negativo y cierra con lo elegido', async () => {
    const { cerrar, usuario } = pintarCierre();
    expect(screen.getByRole('heading', { name: 'Así te fue en diciembre' })).toBeDefined();
    await siguiente(usuario);
    expect(screen.getByText('Regresa a sin sobre')).toBeDefined();
    expect(screen.getByText('Veterinario')).toBeDefined();
    await siguiente(usuario);
    expect(screen.getByRole('heading', { name: 'Te pasaste en un sobre' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Siguiente' }).hasAttribute('disabled')).toBe(true);
    await usuario.click(screen.getByRole('radio', { name: 'Cubrirlo con lo que sobró' }));
    expect(screen.getByText('$1,310')).toBeDefined();
    await siguiente(usuario);
    const cerrarBoton = screen.getByRole('button', { name: 'Cerrar diciembre y empezar enero' });
    expect(cerrarBoton.hasAttribute('disabled')).toBe(true);
    await usuario.click(screen.getByRole('radio', { name: 'Enero 2027 completo' }));
    await usuario.click(cerrarBoton);
    expect(cerrar).toHaveBeenCalledWith('p-dic', { decisiones: { 's-super': 'cubrir' }, siguiente: { termina: '2027-01-31', nombre: 'Enero 2027' } }, expect.any(String));
    expect(await screen.findByRole('heading', { name: 'Empezó Enero 2027' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Repartir ahora' }).getAttribute('href')).toBe('/repartir');
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  it('"Atrás" regresa al paso anterior sin perder lo elegido', async () => {
    const { usuario } = pintarCierre();
    await siguiente(usuario);
    await siguiente(usuario);
    await usuario.click(screen.getByRole('radio', { name: 'Pasarlo a enero' }));
    await usuario.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(screen.getByRole('heading', { name: 'Lo que sobró' })).toBeDefined();
    await siguiente(usuario);
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Pasarlo a enero' }).checked).toBe(true);
  });

  it('guarda el avance en el teléfono y al volver sigue en el mismo paso', async () => {
    const { usuario } = pintarCierre();
    await siguiente(usuario);
    await siguiente(usuario);
    expect(JSON.parse(localStorage.getItem(CLAVE) ?? '{}')).toMatchObject({ periodoId: 'p-dic', paso: 3 });
    document.body.innerHTML = '';
    pintarCierre();
    expect(screen.getByText('Paso 3 de 4')).toBeDefined();
  });

  it('si el back pide decidir un negativo, regresa a ese paso y enseña el mensaje', async () => {
    const cerrar = vi.fn((): Promise<ResultadoDelCierre> => Promise.resolve({ tipo: 'error', mensaje: 'Falta decidir qué hacemos con un sobre en negativo.', paso: 3 }));
    localStorage.setItem(CLAVE, JSON.stringify({ periodoId: 'p-dic', paso: 4, decisiones: { 's-super': 'cubrir' }, siguiente: 'sugerido', termina: '', nombre: '' }));
    const { usuario } = pintarCierre(cerrar);
    await usuario.click(screen.getByRole('button', { name: 'Cerrar diciembre y empezar enero' }));
    expect(await screen.findByText('Falta decidir qué hacemos con un sobre en negativo.')).toBeDefined();
    expect(screen.getByText('Paso 3 de 4')).toBeDefined();
  });
});

describe('Inicio con un cierre a medias', () => {
  it('si guardaste un cierre a medias, la tarjeta dice en qué paso ibas y ofrece continuar', () => {
    localStorage.setItem(CLAVE, JSON.stringify({ periodoId: 'p-dic', paso: 3, decisiones: {}, siguiente: null, termina: '', nombre: '' }));
    conSesion(<TarjetaDeCierre cierre={{ titulo: 'Tu periodo de diciembre ya terminó', tituloAMedias: 'Diciembre terminó y no lo has cerrado', mes: 'diciembre', detalle: '', accion: 'Cerrar diciembre' }} />);
    expect(screen.getByRole('heading', { name: 'Diciembre terminó y no lo has cerrado' })).toBeDefined();
    expect(screen.getByText(/Ibas en el paso 3 de 4/)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Continuar cierre' }).getAttribute('href')).toBe('/periodo/cerrar');
  });
});

describe('Periodos anteriores', () => {
  it('sin periodos cerrados explica que aquí verás cómo te fue', () => {
    conSesion(<PeriodosAnterioresVista periodos={periodosAnteriores([])} />);
    expect(screen.getByRole('heading', { name: 'Aún no cierras ningún periodo' })).toBeDefined();
  });

  it('lista los periodos cerrados y cada uno abre su detalle', () => {
    conSesion(<PeriodosAnterioresVista periodos={periodosAnteriores([{ id: 'p-nov', nombre: 'Noviembre 2026', inicia: '2026-11-01', termina: '2026-11-30', cerrado: true, resumen: RESUMEN_DE_PRUEBA }])} />);
    expect(screen.getByRole('link', { name: /Noviembre 2026/ }).getAttribute('href')).toBe('/periodo/p-nov');
  });
});
