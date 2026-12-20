import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { archivarSobre, crearSobre, eliminarSobre, guardarSobre, montoParaEditar } from './guardar-sobres';

function api(respuesta: RespuestaDeApi) {
  const pedidos: PedidoALaApi[] = [];
  return {
    pedidos,
    enviar: (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      return Promise.resolve(respuesta);
    },
  };
}

describe('guardar sobres', () => {
  it('crea el sobre con su tipo, su meta en centavos y su emoji, y regresa su id', async () => {
    const conexion = api({ ok: true, datos: { id: 's-nuevo', nombre: 'Súper' } });
    expect(await crearSobre(conexion.enviar, { tipo: 'gasto', nombre: 'Súper', metaCentavos: centavos(300000n), icono: '🛒' })).toEqual({ tipo: 'listo', id: 's-nuevo' });
    expect(conexion.pedidos).toEqual([{ metodo: 'POST', ruta: '/sobres', cuerpo: { nombre: 'Súper', tipo: 'gasto', metaCentavos: '300000', icono: '🛒' } }]);
  });

  it('un nombre repetido se explica', async () => {
    const conexion = api({ ok: false, codigo: 'NOMBRE_REPETIDO', mensaje: null });
    expect(await crearSobre(conexion.enviar, { tipo: 'ahorro', nombre: 'Viaje', metaCentavos: centavos(0n), icono: null })).toEqual({ tipo: 'error', mensaje: 'Ya tienes un sobre con ese nombre.' });
  });

  it('editar manda nombre, meta y emoji, y archivar manda archivado', async () => {
    const conexion = api({ ok: true, datos: null });
    await guardarSobre(conexion.enviar, 's1', { nombre: 'Comida', metaCentavos: centavos(250000n), icono: null });
    await archivarSobre(conexion.enviar, 's1');
    expect(conexion.pedidos).toEqual([
      { metodo: 'PATCH', ruta: '/sobres/s1', cuerpo: { nombre: 'Comida', metaCentavos: '250000', icono: null } },
      { metodo: 'PATCH', ruta: '/sobres/s1', cuerpo: { archivado: true } },
    ]);
  });

  it('eliminar un sobre con movimientos avisa para ofrecer archivarlo', async () => {
    expect(await eliminarSobre(api({ ok: false, codigo: 'TIENE_MOVIMIENTOS', mensaje: null }).enviar, 's1')).toEqual({ tipo: 'tiene_movimientos' });
  });

  it('la meta se enseña para editar sin signo de pesos', () => {
    expect(montoParaEditar(centavos(300050n))).toBe('3,000.50');
  });
});
