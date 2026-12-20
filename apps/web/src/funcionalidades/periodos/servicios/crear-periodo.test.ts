import { describe, expect, it } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { crearPeriodo } from './crear-periodo';

const PERIODO = { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' };

function api(respuestas: Record<string, RespuestaDeApi>) {
  const pedidos: PedidoALaApi[] = [];
  return {
    pedidos,
    enviar: (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      return Promise.resolve(respuestas[pedido.ruta] ?? { ok: true, datos: null });
    },
  };
}

describe('crearPeriodo', () => {
  it('prepara tu cuenta y luego crea el periodo con sus fechas y su nombre', async () => {
    const { pedidos, enviar } = api({});
    expect(await crearPeriodo(enviar, PERIODO)).toEqual({ tipo: 'listo' });
    expect(pedidos).toEqual([
      { metodo: 'POST', ruta: '/inicio' },
      { metodo: 'POST', ruta: '/periodos', cuerpo: PERIODO },
    ]);
  });

  it('si ya hay un periodo abierto o no hay conexión lo explica en palabras', async () => {
    expect(await crearPeriodo(api({ '/periodos': { ok: false, codigo: 'HAY_UN_PERIODO_ABIERTO', mensaje: null } }).enviar, PERIODO)).toEqual({
      tipo: 'error',
      mensaje: 'Ya tienes un periodo abierto. Ciérralo antes de empezar otro.',
    });
    const sinRed = api({ '/inicio': { ok: false, codigo: 'SIN_CONEXION', mensaje: null } });
    expect(await crearPeriodo(sinRed.enviar, PERIODO)).toMatchObject({ tipo: 'error', mensaje: 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.' });
    expect(sinRed.pedidos).toHaveLength(1);
  });
});
