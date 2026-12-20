import { describe, expect, it, vi } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { conCache, type Guardar } from './con-cache';
import { etiquetasAfectadas, etiquetasDeLectura } from './etiquetas';

function almacen() {
  const guardado = new Map<string, RespuestaDeApi>();
  const etiquetasPorClave = new Map<string, readonly string[]>();
  const guardar: Guardar = async (leer, clave, etiquetas) => {
    const llave = clave.join('|');
    const previo = guardado.get(llave);
    if (previo !== undefined) {
      return previo;
    }
    const respuesta = await leer();
    guardado.set(llave, respuesta);
    etiquetasPorClave.set(llave, etiquetas);
    return respuesta;
  };
  const invalidar = (etiqueta: string) => {
    for (const [llave, etiquetas] of etiquetasPorClave) {
      if (etiquetas.includes(etiqueta)) {
        guardado.delete(llave);
      }
    }
  };
  return { guardar, invalidar, guardado };
}

function apiDe(usuario: string) {
  const pedidos: PedidoALaApi[] = [];
  const enviar = vi.fn((pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
    pedidos.push(pedido);
    return Promise.resolve({ ok: true, datos: { de: usuario, ruta: pedido.ruta, vez: pedidos.length } });
  });
  return { enviar, pedidos };
}

describe('caché de la API', () => {
  it('leer dos veces lo mismo solo le pide una vez a la API', async () => {
    const { guardar, invalidar } = almacen();
    const api = apiDe('ana');
    const enviar = conCache(api.enviar, 'u-ana', guardar, invalidar);
    const primera = await enviar({ metodo: 'GET', ruta: '/resumen' });
    const segunda = await enviar({ metodo: 'GET', ruta: '/resumen' });
    expect(segunda).toEqual(primera);
    expect(api.pedidos).toHaveLength(1);
  });

  it('dos personas distintas nunca comparten lo guardado, aunque pidan la misma ruta', async () => {
    const { guardar, invalidar } = almacen();
    const ana = apiDe('ana');
    const beto = apiDe('beto');
    await conCache(ana.enviar, 'u-ana', guardar, invalidar)({ metodo: 'GET', ruta: '/resumen' });
    const deBeto = await conCache(beto.enviar, 'u-beto', guardar, invalidar)({ metodo: 'GET', ruta: '/resumen' });
    expect(deBeto).toMatchObject({ ok: true, datos: { de: 'beto' } });
    expect(beto.pedidos).toHaveLength(1);
    expect(etiquetasDeLectura('u-ana', '/resumen')).not.toEqual(etiquetasDeLectura('u-beto', '/resumen'));
  });

  it('guardar un gasto invalida lo de esa persona y la siguiente lectura trae datos nuevos', async () => {
    const { guardar, invalidar } = almacen();
    const api = apiDe('ana');
    const enviar = conCache(api.enviar, 'u-ana', guardar, invalidar);
    await enviar({ metodo: 'GET', ruta: '/sobres?periodoId=p1' });
    await enviar({ metodo: 'POST', ruta: '/pagos', cuerpo: {} });
    const despues = await enviar({ metodo: 'GET', ruta: '/sobres?periodoId=p1' });
    expect(despues).toMatchObject({ datos: { vez: 3 } });
  });

  it('guardar algo de una persona no borra lo guardado de otra', async () => {
    const { guardar, invalidar } = almacen();
    const ana = apiDe('ana');
    const beto = apiDe('beto');
    await conCache(beto.enviar, 'u-beto', guardar, invalidar)({ metodo: 'GET', ruta: '/resumen' });
    await conCache(ana.enviar, 'u-ana', guardar, invalidar)({ metodo: 'POST', ruta: '/pagos', cuerpo: {} });
    await conCache(beto.enviar, 'u-beto', guardar, invalidar)({ metodo: 'GET', ruta: '/resumen' });
    expect(beto.pedidos).toHaveLength(1);
  });

  it('una respuesta con error no se guarda y la siguiente vez se vuelve a pedir', async () => {
    const { guardar, invalidar, guardado } = almacen();
    const enviarApi = vi.fn((): Promise<RespuestaDeApi> => Promise.resolve({ ok: false, codigo: 'SIN_CONEXION', mensaje: null }));
    const enviar = conCache(enviarApi, 'u-ana', guardar, invalidar);
    expect(await enviar({ metodo: 'GET', ruta: '/resumen' })).toEqual({ ok: false, codigo: 'SIN_CONEXION', mensaje: null });
    await enviar({ metodo: 'GET', ruta: '/resumen' });
    expect(enviarApi).toHaveBeenCalledTimes(2);
    expect(guardado.size).toBe(0);
  });

  it('una escritura que falla no invalida nada', async () => {
    const invalidar = vi.fn();
    const enviar = conCache(() => Promise.resolve({ ok: false, codigo: 'MONTO_INVALIDO', mensaje: null }), 'u-ana', almacen().guardar, invalidar);
    await enviar({ metodo: 'POST', ruta: '/pagos', cuerpo: {} });
    expect(invalidar).not.toHaveBeenCalled();
  });

  it('cada lectura lleva la etiqueta de su recurso y de la persona', () => {
    expect(etiquetasDeLectura('u1', '/resumen')).toEqual(['resumen:u1']);
    expect(etiquetasDeLectura('u1', '/sobres?periodoId=p1')).toEqual(['sobres:u1']);
    expect(etiquetasDeLectura('u1', '/tarjetas')).toEqual(['cuentas:u1']);
    expect(etiquetasDeLectura('u1', '/movimientos-entre-sobres/g1')).toEqual(['movimientos:u1']);
    expect(etiquetasDeLectura('u1', '/transacciones/t1')).toEqual(['movimientos:u1']);
    expect(etiquetasDeLectura('u1', '/periodos/ahorro')).toEqual(['periodos:u1']);
  });

  it('cada escritura invalida exactamente lo que cambia', () => {
    const dinero = ['resumen:u1', 'sobres:u1', 'cuentas:u1', 'movimientos:u1', 'periodos:u1', 'categorias:u1'];
    expect(etiquetasAfectadas('u1', '/pagos')).toEqual(dinero);
    expect(etiquetasAfectadas('u1', '/movimientos-entre-sobres/g1/reversa')).toEqual(dinero);
    expect(etiquetasAfectadas('u1', '/transacciones/t1/correccion')).toEqual(dinero);
    expect(etiquetasAfectadas('u1', '/cuentas/c1/saldo-de-inversion')).toEqual(dinero);
    expect(etiquetasAfectadas('u1', '/sobres/s1')).toEqual(['sobres:u1', 'resumen:u1', 'periodos:u1', 'movimientos:u1']);
    expect(etiquetasAfectadas('u1', '/cuentas/c1')).toEqual(['cuentas:u1', 'resumen:u1', 'sobres:u1', 'movimientos:u1']);
    expect(etiquetasAfectadas('u1', '/categorias/k1')).toEqual(['categorias:u1', 'resumen:u1', 'movimientos:u1']);
    expect(etiquetasAfectadas('u1', '/periodos/p1/cierre')).toHaveLength(7);
  });
});
