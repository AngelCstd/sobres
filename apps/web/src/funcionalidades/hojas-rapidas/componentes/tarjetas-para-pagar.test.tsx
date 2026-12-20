import { centavos } from '@presupuestos/dominio/dinero';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { AvisoDeListo } from '@/funcionalidades/registro/componentes/aviso-de-listo';
import { ProveedorDelAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import { ListaDeSobres, TEXTO_DE_LAS_TARJETAS } from '@/funcionalidades/sobres/componentes/lista-de-sobres';
import { esquemaDeSobres, esquemaDeTarjetas } from '@/funcionalidades/sobres/esquemas/sobres';
import { pantallaDeSobres } from '@/funcionalidades/sobres/servicios/pantalla-de-sobres';
import { SOBRES_EN_JSON, TARJETAS_EN_JSON } from '@/funcionalidades/sobres/servicios/sobres-de-prueba';
import { type AccionesRapidas, ProveedorDeHojasRapidas } from '../hooks/acciones-rapidas';
import { cuentasDeLosPagos } from '../servicios/cuentas-de-los-pagos';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { TarjetasParaPagar } from './tarjetas-para-pagar';

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));
vi.mock('@/funcionalidades/autenticacion/acciones/iniciar-sesion', () => ({ cerrarSesion: vi.fn() }));

const sobres = esquemaDeSobres.parse(SOBRES_EN_JSON);
const tarjetas = esquemaDeTarjetas.parse(TARJETAS_EN_JSON);

const DATOS: DatosRapidos = {
  cuentas: [],
  sobres: [
    { valor: 's-pr', titulo: 'Por repartir', icono: '💵', detalle: 'Tienes $1,850', libre: centavos(185000n) },
    { valor: 's-comida', titulo: 'Comida', icono: '🍜', detalle: 'Libres $1,000', libre: centavos(100000n) },
  ],
  tarjetas: { 'c-azul': { debes: centavos(420000n), delCorte: null, fechaLimite: null, apartado: centavos(380000n), pagoId: 's-azul' } },
};

function pintar() {
  const registrar = vi.fn<AccionesRapidas['registrar']>(() => Promise.resolve({ tipo: 'listo' as const, transaccionId: null, grupoId: 'g-1' }));
  const pantalla = pantallaDeSobres(sobres, tarjetas);
  render(
    <ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>
      <ProveedorDelAvisoDeListo deshacer={vi.fn()} deshacerSobres={vi.fn()}>
        <ProveedorDeHojasRapidas acciones={{ registrar, nuevaClave: () => 'k1' }}>
          <ListaDeSobres pantalla={pantalla} tarjetas={<TarjetasParaPagar filas={pantalla.tarjetas} cuentas={cuentasDeLosPagos(sobres, tarjetas)} datos={DATOS} />} />
        </ProveedorDeHojasRapidas>
        <AvisoDeListo />
      </ProveedorDelAvisoDeListo>
    </ProveedorDeSesion>,
  );
  return { registrar, usuario: userEvent.setup() };
}

describe('Apartar para la tarjeta desde Sobres', () => {
  it('cada sobre de pago sabe de qué tarjeta es', () => {
    expect(cuentasDeLosPagos(sobres, tarjetas)).toEqual({ 's-azul': { id: 'c-azul', nombre: 'Azul' } });
  });

  it('la sección explica qué se aparta solo y qué se aparta a mano', () => {
    pintar();
    expect(screen.getByText(TEXTO_DE_LAS_TARJETAS)).toBeDefined();
    expect(TEXTO_DE_LAS_TARJETAS).toBe('Lo que gastas con tarjeta se aparta solo. Lo demás que debes, apártalo aquí.');
  });

  it('tocar el pago de una tarjeta abre Apartar con lo que falta sugerido, sin sobre elegido y con enlace a la tarjeta', async () => {
    const { registrar, usuario } = pintar();
    await usuario.click(screen.getByRole('button', { name: /Apartar para Pago de Azul/ }));
    const hoja = screen.getByRole('dialog', { name: 'Apartar para Azul' });
    expect(within(hoja).getByRole<HTMLInputElement>('textbox', { name: '¿Cuánto apartas?' }).value).toBe('400.00');
    expect(within(hoja).getByRole('button', { name: /Sale de/ }).textContent).not.toMatch(/Comida|Por repartir/);
    expect(within(hoja).getByRole('link', { name: 'Ver tarjeta' }).getAttribute('href')).toBe('/cuentas/c-azul');
    expect(within(hoja).getByRole('button', { name: 'Apartar $400' }).hasAttribute('disabled')).toBe(true);
    expect(registrar).not.toHaveBeenCalled();
  });

  it('apartar desde Sobres mueve el dinero al pago de la tarjeta y deja deshacerlo', async () => {
    const { registrar, usuario } = pintar();
    await usuario.click(screen.getByRole('button', { name: /Apartar para Pago de Azul/ }));
    await usuario.click(screen.getByRole('button', { name: /Sale de/ }));
    const lista = screen.getAllByRole('dialog').at(-1);
    if (lista === undefined) {
      throw new Error('No se abrió la lista de sobres');
    }
    await usuario.click(within(lista).getByRole('button', { name: /Comida/ }));
    await usuario.click(screen.getByRole('button', { name: 'Apartar $400' }));
    expect(registrar.mock.calls[0]?.[0]).toMatchObject({ tipo: 'apartar' });
    expect(await screen.findByText('Listo, apartaste $400 para Azul')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDefined();
  });
});
