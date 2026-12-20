import { describe, expect, it } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { leerSobre, leerSobres } from './leer-sobres';
import { opcionesParaMover } from './opciones-de-sobres';
import { pedidoDeAsignacion, pedidoDeMovimiento } from './pedidos-de-sobres';
import { esquemaDeSobres } from '../esquemas/sobres';
import { MOVIMIENTOS_EN_JSON, SOBRES_EN_JSON, TARJETAS_EN_JSON } from './sobres-de-prueba';
import { centavos } from '@presupuestos/dominio/dinero';

const PERIODO = { id: 'p1', nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31', hoy: '2026-12-19' };

function api(cambios: Record<string, RespuestaDeApi> = {}) {
  const pedidos: PedidoALaApi[] = [];
  const respuestas: Record<string, RespuestaDeApi> = {
    '/resumen': { ok: true, datos: { periodo: PERIODO } },
    '/sobres?periodoId=p1': { ok: true, datos: SOBRES_EN_JSON },
    '/cuentas': { ok: true, datos: TARJETAS_EN_JSON },
    '/sobres/s-comida/movimientos': { ok: true, datos: [...MOVIMIENTOS_EN_JSON, { fecha: '2026-11-20', clase: 'gasto', monto: '-100', transaccionId: 'tv', descripcion: 'Viejo' }] },
    ...cambios,
  };
  return {
    pedidos,
    enviar: (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      return Promise.resolve(respuestas[pedido.ruta] ?? { ok: false, codigo: null, mensaje: null });
    },
  };
}

describe('leerSobres', () => {
  it('pide los sobres del periodo abierto y solo se queda con las tarjetas de las cuentas', async () => {
    const lectura = await leerSobres(api().enviar);
    expect(lectura.tipo === 'listo' && lectura.datos.tarjetas.map((tarjeta) => tarjeta.nombre)).toEqual(['Azul']);
  });

  it('sin periodo abierto avisa sin_periodo y si algo falla avisa error', async () => {
    expect(await leerSobres(api({ '/resumen': { ok: false, codigo: 'SIN_PERIODO_ABIERTO', mensaje: null } }).enviar)).toEqual({ tipo: 'sin_periodo' });
    expect(await leerSobres(api({ '/cuentas': { ok: false, codigo: null, mensaje: null } }).enviar)).toEqual({ tipo: 'error' });
  });

  it('el detalle trae solo los movimientos de este periodo y un sobre que no es tuyo no existe', async () => {
    const lectura = await leerSobre(api().enviar, 's-comida');
    expect(lectura.tipo === 'listo' && lectura.datos.movimientos.map((movimiento) => movimiento.fecha)).toEqual(['2026-12-15', '2026-12-19', '2026-12-15']);
    expect(await leerSobre(api().enviar, 's-pr')).toEqual({ tipo: 'no_existe' });
  });

  it('meter y mover dinero mandan el monto en centavos como texto y la clave de idempotencia', () => {
    expect(pedidoDeAsignacion('s1', centavos(150000n), 'k1')).toEqual({
      metodo: 'POST',
      ruta: '/asignaciones',
      cuerpo: { sobreId: 's1', montoCentavos: '150000', fecha: null },
      clave: 'k1',
    });
    expect(pedidoDeMovimiento('s1', 's2', centavos(30000n), 'k2').cuerpo).toEqual({ sobreOrigenId: 's1', sobreDestinoId: 's2', montoCentavos: '30000', fecha: null });
  });

  it('Mover ofrece Por repartir para regresar dinero a lo que tienes por repartir, y no ofrece los sobres de pago de tarjeta', () => {
    const opciones = opcionesParaMover(esquemaDeSobres.parse(SOBRES_EN_JSON));
    expect(opciones[0]).toMatchObject({ valor: 's-pr', titulo: 'Por repartir', detalle: 'Tienes $1,850', libre: 185000n });
    expect(opciones.map((opcion) => opcion.valor)).not.toContain('s-azul');
  });
});
