import { describe, expect, it } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { necesitaOnboarding } from './destino-del-inicio';

function apiQueResponde(respuesta: RespuestaDeApi) {
  const pedidos: PedidoALaApi[] = [];
  const enviar = (pedido: PedidoALaApi) => {
    pedidos.push(pedido);
    return Promise.resolve(respuesta);
  };
  return { enviar, pedidos };
}

describe('necesitaOnboarding', () => {
  it('una cuenta sin periodos va al onboarding', async () => {
    const { enviar, pedidos } = apiQueResponde({ ok: true, datos: [] });

    expect(await necesitaOnboarding(enviar)).toBe(true);
    expect(pedidos).toEqual([{ metodo: 'GET', ruta: '/periodos' }]);
  });

  it('una cuenta que ya tiene periodos se queda en el inicio', async () => {
    const { enviar } = apiQueResponde({ ok: true, datos: [{ id: 'p1' }] });

    expect(await necesitaOnboarding(enviar)).toBe(false);
  });

  it('si la API falla se queda en el inicio en lugar de mandar al onboarding', async () => {
    const { enviar } = apiQueResponde({ ok: false, codigo: 'SIN_CONEXION', mensaje: null });

    expect(await necesitaOnboarding(enviar)).toBe(false);
  });

  it('si la API responde algo que no es una lista se queda en el inicio', async () => {
    const { enviar } = apiQueResponde({ ok: true, datos: null });

    expect(await necesitaOnboarding(enviar)).toBe(false);
  });
});
