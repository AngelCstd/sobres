import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { type AccionesDelRegistro, ProveedorDelRegistro } from '../hooks/acciones-del-registro';
import { ProveedorDelAvisoDeListo } from '../hooks/aviso-de-listo';
import { leerCatalogo } from '../servicios/catalogo-de-registro';
import { apiDePrueba } from '../servicios/catalogo-de-prueba';
import { SelectorDeCategoria } from '@/funcionalidades/onboarding/componentes/selector-de-categoria';
import { Registro } from './registro';

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));

async function pintar(crearCategoria?: AccionesDelRegistro['crearCategoria']) {
  const lectura = await leerCatalogo(apiDePrueba().enviar);
  if (lectura.tipo !== 'listo') {
    throw new TypeError(lectura.tipo);
  }
  const acciones: AccionesDelRegistro = {
    registrar: vi.fn<AccionesDelRegistro['registrar']>(() => Promise.resolve({ tipo: 'listo' as const, transaccionId: 't1' })),
    deshacer: vi.fn(),
    crearCuenta: vi.fn(),
    nuevaClave: () => 'clave-1',
    ...(crearCategoria === undefined ? {} : { crearCategoria }),
  };
  render(
    <ProveedorDelAvisoDeListo deshacer={vi.fn()}>
      <ProveedorDelRegistro acciones={acciones}>
        <Registro formulario="gasto" catalogo={lectura.catalogo} />
      </ProveedorDelRegistro>
    </ProveedorDelAvisoDeListo>,
  );
  return { acciones, usuario: userEvent.setup() };
}

function hojaDeArriba(): HTMLElement {
  const hoja = screen.getAllByRole('dialog').at(-1);
  if (hoja === undefined) {
    throw new TypeError('No hay ninguna hoja abierta');
  }
  return hoja;
}

describe('Nueva categoría desde el gasto', () => {
  it('crea la categoría en una hoja encima de la parte, sin nada elegido, y la deja elegida', async () => {
    const crearCategoria = vi.fn<NonNullable<AccionesDelRegistro['crearCategoria']>>(() => Promise.resolve({ tipo: 'listo' as const, id: 'k-gatos' }));
    const { usuario } = await pintar(crearCategoria);
    await usuario.click(screen.getByRole('button', { name: '+ Agregar parte' }));
    await usuario.type(within(hojaDeArriba()).getByRole('textbox', { name: '¿Cuánto?' }), '50');
    await usuario.click(within(hojaDeArriba()).getByRole('button', { name: '+ Nueva categoría' }));
    const nueva = screen.getByRole('dialog', { name: 'Nueva categoría' });
    expect(within(nueva).getAllByRole<HTMLInputElement>('radio').some((opcion) => opcion.checked)).toBe(false);
    await usuario.type(within(nueva).getByRole('textbox', { name: 'Nombre' }), 'Gatos');
    await usuario.click(within(nueva).getByRole('radio', { name: 'Durazno' }));
    await usuario.click(within(nueva).getByRole('radio', { name: '🐱' }));
    await usuario.click(within(nueva).getByRole('button', { name: 'Crear categoría' }));
    expect(crearCategoria).toHaveBeenCalledWith({ nombre: 'Gatos', color: 'durazno', icono: '🐱' });
    expect(screen.queryByRole('dialog', { name: 'Nueva categoría' })).toBeNull();
    const parte = screen.getByRole('dialog', { name: 'Agregar parte' });
    expect(within(parte).getByRole<HTMLInputElement>('radio', { name: /Gatos/ }).checked).toBe(true);
    expect(within(parte).getByRole<HTMLInputElement>('textbox', { name: '¿Cuánto?' }).value).toBe('50');
  });

  it('si el back no deja crearla, enseña el motivo y no cierra la hoja', async () => {
    const crearCategoria = vi.fn<NonNullable<AccionesDelRegistro['crearCategoria']>>(() => Promise.resolve({ tipo: 'error' as const, mensaje: 'Ya tienes una categoría con ese nombre.' }));
    const { usuario } = await pintar(crearCategoria);
    await usuario.click(screen.getByRole('button', { name: '+ Agregar parte' }));
    await usuario.click(within(hojaDeArriba()).getByRole('button', { name: '+ Nueva categoría' }));
    const nueva = screen.getByRole('dialog', { name: 'Nueva categoría' });
    await usuario.type(within(nueva).getByRole('textbox', { name: 'Nombre' }), 'Súper');
    await usuario.click(within(nueva).getByRole('radio', { name: 'Durazno' }));
    await usuario.click(within(nueva).getByRole('radio', { name: '🐱' }));
    await usuario.click(within(nueva).getByRole('button', { name: 'Crear categoría' }));
    expect(await within(nueva).findByText('Ya tienes una categoría con ese nombre.')).toBeDefined();
    expect(screen.getByRole('dialog', { name: 'Nueva categoría' })).toBeDefined();
  });

  it('sin la acción de crear, el gasto no ofrece "+ Nueva categoría"', async () => {
    const { usuario } = await pintar();
    await usuario.click(screen.getByRole('button', { name: '+ Agregar parte' }));
    expect(within(hojaDeArriba()).queryByRole('button', { name: '+ Nueva categoría' })).toBeNull();
  });

  it('sin ninguna categoría, el aviso de vacío ofrece crear la primera', async () => {
    const alPedirNueva = vi.fn();
    render(<SelectorDeCategoria categorias={[]} valor="" alCambiar={vi.fn()} alPedirNueva={alPedirNueva} />);
    await userEvent.setup().click(screen.getByRole('button', { name: '+ Nueva categoría' }));
    expect(alPedirNueva).toHaveBeenCalledTimes(1);
  });
});
