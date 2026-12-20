import { centavos } from '@presupuestos/dominio/dinero';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AvisoDeListo } from '@/funcionalidades/registro/componentes/aviso-de-listo';
import { type AccionesDelRegistro, ProveedorDelRegistro } from '@/funcionalidades/registro/hooks/acciones-del-registro';
import { ProveedorDelAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import type { ResultadoDelRegistro } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { pedidoDeCobro } from '@/funcionalidades/registro/servicios/pedidos-de-registro';
import type { AvisoDelInicio } from '../servicios/pantalla-del-inicio';
import { BloqueDeAvisos } from './bloque-de-avisos';

const AVISO: AvisoDelInicio = {
  id: 'deben-c3',
  icono: 'persona',
  titulo: 'Sofi te debe $450',
  detalle: 'Cuando te pague, regístralo',
  accion: 'Ya me pagó',
  ruta: '/cuentas/c3',
  urgente: false,
  cobro: { personaId: 'c3', nombre: 'Sofi', debe: centavos(45000n) },
};

const CUENTAS = [{ valor: 'c-bbva', titulo: 'BBVA débito', detalle: 'Tienes $13,300' }];

function pintar(respuestas: ResultadoDelRegistro[], cuentas = CUENTAS) {
  const registrar = vi.fn<AccionesDelRegistro['registrar']>(() => Promise.resolve(respuestas.shift() ?? { tipo: 'listo', transaccionId: 't9' }));
  const acciones = { registrar, deshacer: vi.fn(), crearCuenta: vi.fn(), nuevaClave: () => 'k1' };
  render(
    <ProveedorDelRegistro acciones={acciones}>
      <ProveedorDelAvisoDeListo deshacer={vi.fn()}>
        <BloqueDeAvisos avisos={[AVISO]} cuentas={cuentas} />
        <AvisoDeListo />
      </ProveedorDelAvisoDeListo>
    </ProveedorDelRegistro>,
  );
  return { registrar, usuario: userEvent.setup() };
}

describe('Ya me pagó', () => {
  it('abre la hoja con lo que te debe, sin cuenta elegida, y registra el cobro en la cuenta que eliges', async () => {
    const { registrar, usuario } = pintar([]);
    await usuario.click(screen.getByRole('button', { name: 'Ya me pagó: Sofi te debe $450' }));
    const hoja = screen.getByRole('dialog', { name: 'Sofi te pagó' });
    expect(within(hoja).getByText('Te debía $450')).toBeDefined();
    expect(within(hoja).getByRole('button', { name: /¿A qué cuenta entró\?.*Elegir…/ })).toBeDefined();
    await usuario.click(within(hoja).getByRole('button', { name: /¿A qué cuenta entró\?/ }));
    await usuario.click(within(screen.getByRole('dialog', { name: '¿A qué cuenta entró?' })).getByRole('button', { name: /BBVA débito/ }));
    await usuario.click(within(hoja).getByRole('button', { name: 'Registrar pago' }));
    expect(registrar).toHaveBeenCalledWith(pedidoDeCobro({ personaId: 'c3', nombre: 'Sofi', cuentaId: 'c-bbva', monto: centavos(45000n) }), 'k1');
    expect(await screen.findByText('Listo, Sofi te pagó $450')).toBeDefined();
  });

  it('si falla la conexión lo dice y deja intentar otra vez sin cerrar la hoja', async () => {
    const { registrar, usuario } = pintar([{ tipo: 'error', mensaje: 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.' }]);
    await usuario.click(screen.getByRole('button', { name: 'Ya me pagó: Sofi te debe $450' }));
    await usuario.click(screen.getByRole('button', { name: /¿A qué cuenta entró\?/ }));
    await usuario.click(within(screen.getByRole('dialog', { name: '¿A qué cuenta entró?' })).getByRole('button', { name: /BBVA débito/ }));
    await usuario.click(screen.getByRole('button', { name: 'Registrar pago' }));
    expect(await screen.findByText('No pudimos registrar el pago. Revisa tu conexión e inténtalo otra vez.')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Intentar otra vez' }));
    expect(registrar).toHaveBeenCalledTimes(2);
  });

  it('no deja registrar más de lo que te debe ni sin elegir cuenta', async () => {
    const { registrar, usuario } = pintar([]);
    await usuario.click(screen.getByRole('button', { name: 'Ya me pagó: Sofi te debe $450' }));
    const monto = screen.getByLabelText('¿Cuánto te pagó?');
    await usuario.clear(monto);
    await usuario.type(monto, '500');
    await usuario.click(screen.getByRole('button', { name: 'Registrar pago' }));
    expect(screen.getByText('Solo te debía $450.')).toBeDefined();
    expect(screen.getByText('Elige a qué cuenta entró.')).toBeDefined();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('sin cuentas de efectivo el aviso lleva a la persona en vez de abrir la hoja', () => {
    pintar([], []);
    expect(screen.getByRole('link', { name: 'Ya me pagó: Sofi te debe $450' }).getAttribute('href')).toBe('/cuentas/c3');
  });
});
