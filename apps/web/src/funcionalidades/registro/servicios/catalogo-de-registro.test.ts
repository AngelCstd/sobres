import { describe, expect, it } from 'vitest';
import { esquemaDeCategorias, esquemaDeCuentas } from '../esquemas/catalogo';
import { armarCatalogo, leerCatalogo } from './catalogo-de-registro';
import { apiDePrueba, CATEGORIAS_DE_PRUEBA, CUENTAS_DE_PRUEBA, PERIODO_DE_PRUEBA } from './catalogo-de-prueba';

async function catalogo() {
  const lectura = await leerCatalogo(apiDePrueba().enviar);
  if (lectura.tipo !== 'listo') {
    throw new TypeError(lectura.tipo);
  }
  return lectura.catalogo;
}

describe('leerCatalogo', () => {
  it('separa efectivo, tarjetas, personas y fuentes, y no incluye cuentas de categoría', async () => {
    const leido = await catalogo();
    expect(leido.efectivo.map((opcion) => opcion.titulo)).toEqual(['BBVA débito']);
    expect(leido.cuentas.map((opcion) => [opcion.titulo, opcion.detalle])).toEqual([
      ['BBVA débito', 'Tienes $8,200'],
      ['Azul', 'Tarjeta · debes $1,500'],
    ]);
    expect(leido.personas).toEqual([{ valor: 'c-ian', titulo: 'Ian', detalle: 'Te debe $450', icono: undefined }]);
    expect(leido.fuentes.map((opcion) => opcion.titulo)).toEqual(['Sueldo']);
  });

  it('los gastos salen de sobres de gasto y ahorro; para prestar también Por repartir, primero', async () => {
    const leido = await catalogo();
    expect(leido.sobresParaGastar.map((opcion) => [opcion.titulo, opcion.detalle])).toEqual([
      ['Despensa', 'Libres $3,000'],
      ['Viaje', 'Ahorrado $5,000'],
    ]);
    expect(leido.sobresParaPrestar.map((opcion) => opcion.valor)).toEqual(['s-pr', 's-desp', 's-viaje']);
    expect(leido.porRepartirId).toBe('s-pr');
    expect(leido.porRepartir).toBe(120000n);
  });

  it('al capturar no ofrece la categoría de sistema Ajuste, ni marcada por el back ni por su nombre', () => {
    const conAjusteSinMarca = [...CATEGORIAS_DE_PRUEBA, { id: 'k-aj2', nombre: 'Ajuste', sinCategoria: false, color: null, icono: null, gastado: '0' }];
    const leidas = esquemaDeCategorias.parse(conAjusteSinMarca);
    const armado = armarCatalogo({ periodo: PERIODO_DE_PRUEBA, cuentas: [], sobres: [], categorias: leidas });
    expect(armado.categorias.map((categoria) => categoria.nombre)).toEqual(['Súper']);
  });

  it('el emoji de personas, cuentas y sobres llega del back cuando lo manda, y si no queda vacío', () => {
    const cuentas = esquemaDeCuentas.parse([{ id: 'c-sofi', tipo: 'persona', nombre: 'Sofi', saldo: '0', icono: '👩' }, ...CUENTAS_DE_PRUEBA]);
    const armado = armarCatalogo({ periodo: PERIODO_DE_PRUEBA, cuentas, sobres: [], categorias: [] });
    expect(armado.personas.map((persona) => [persona.titulo, persona.icono])).toEqual([
      ['Sofi', '👩'],
      ['Ian', undefined],
    ]);
  });

  it('deja fuera Sin categoría y pide sobres y categorías del periodo abierto', async () => {
    const api = apiDePrueba();
    const lectura = await leerCatalogo(api.enviar);
    expect(lectura.tipo === 'listo' && lectura.catalogo.categorias.map((categoria) => categoria.nombre)).toEqual(['Súper']);
    expect(api.pedidos.map((pedido) => pedido.ruta)).toContain('/sobres?periodoId=p1');
  });

  it('sin periodo abierto avisa sin_periodo y si algo falla avisa error', async () => {
    expect(await leerCatalogo(apiDePrueba({ '/resumen': { ok: false, codigo: 'SIN_PERIODO_ABIERTO', mensaje: null } }).enviar)).toEqual({ tipo: 'sin_periodo' });
    expect(await leerCatalogo(apiDePrueba({ '/cuentas': { ok: false, codigo: null, mensaje: null } }).enviar)).toEqual({ tipo: 'error' });
  });
});
