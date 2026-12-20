import { describe, expect, it } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { esquemaDeCategorias } from '../esquemas/categorias';
import { crearCategoria, eliminarCategoria, filasDeCategorias, leerCategoria, leerCategorias } from './categorias';

const CATEGORIAS_EN_JSON = [
  { id: 'k-super', nombre: 'Súper', sinCategoria: false, color: 'salvia', icono: '🥦', archivada: false, gastado: '120000' },
  { id: 'k-cine', nombre: 'Cine', sinCategoria: false, color: 'cielo', icono: '🎬', archivada: true, gastado: '0' },
  { id: 'k-ajuste', nombre: 'Ajuste', sinCategoria: false, color: null, icono: null, archivada: false, gastado: '0' },
  { id: 'k-sin', nombre: 'Sin categoría', sinCategoria: true, color: null, icono: null, archivada: false, gastado: '0' },
];

function api(respuestas: Record<string, RespuestaDeApi>) {
  const pedidos: PedidoALaApi[] = [];
  return {
    pedidos,
    enviar: (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      return Promise.resolve(respuestas[`${pedido.metodo} ${pedido.ruta}`] ?? { ok: true, datos: null });
    },
  };
}

const RESUMEN = { ok: true, datos: { periodo: { id: 'p1', nombre: 'Diciembre', inicia: '2026-12-01', termina: '2026-12-31', hoy: '2026-12-19' } } } as const;

describe('categorías', () => {
  it('lista las categorías sin archivadas ni la de Ajuste, y Sin categoría no se edita', () => {
    const filas = filasDeCategorias(esquemaDeCategorias.parse(CATEGORIAS_EN_JSON));
    expect(filas.map((fila) => [fila.nombre, fila.gastado, fila.editable])).toEqual([
      ['Súper', '$1,200.00 este periodo', true],
      ['Sin categoría', 'Nada este periodo', false],
    ]);
  });

  it('pide las categorías del periodo actual', async () => {
    const conexion = api({ 'GET /resumen': RESUMEN, 'GET /categorias?periodoId=p1': { ok: true, datos: CATEGORIAS_EN_JSON } });
    expect((await leerCategorias(conexion.enviar)).tipo).toBe('listo');
    expect(await leerCategoria(conexion.enviar, 'k-sin')).toEqual({ tipo: 'no_existe' });
  });

  it('sin periodo abierto lo dice en lugar de fallar', async () => {
    expect(await leerCategorias(api({ 'GET /resumen': { ok: false, codigo: 'SIN_PERIODO_ABIERTO', mensaje: null } }).enviar)).toEqual({ tipo: 'sin_periodo' });
  });

  it('crea la categoría con color y emoji, y un nombre repetido se explica', async () => {
    const conexion = api({ 'POST /categorias': { ok: true, datos: { id: 'k-nueva' } } });
    expect(await crearCategoria(conexion.enviar, { nombre: 'Gatos', color: 'durazno', icono: '🐱' })).toEqual({ tipo: 'listo', id: 'k-nueva' });
    expect(conexion.pedidos[0]).toEqual({ metodo: 'POST', ruta: '/categorias', cuerpo: { nombre: 'Gatos', color: 'durazno', icono: '🐱' } });
    const repetido = api({ 'POST /categorias': { ok: false, codigo: 'NOMBRE_REPETIDO', mensaje: null } });
    expect(await crearCategoria(repetido.enviar, { nombre: 'Súper', color: 'salvia', icono: '🥦' })).toEqual({ tipo: 'error', mensaje: 'Ya tienes una categoría con ese nombre.' });
  });

  it('eliminar una categoría usada en gastos avisa para ofrecer archivarla', async () => {
    expect(await eliminarCategoria(api({ 'DELETE /categorias/k-super': { ok: false, codigo: 'TIENE_MOVIMIENTOS', mensaje: null } }).enviar, 'k-super')).toEqual({ tipo: 'tiene_movimientos' });
  });
});
