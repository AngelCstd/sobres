import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { crearApp } from './app.js';
import { crearRepositoriosEnMemoria } from './repositorios/memoria/index.js';
import { enviar, filas, montarApp, sobreDeTipo, texto } from './pruebas/escenario-http.js';

const NUEVA = 'usuario-nueva';

function montarAppVacia() {
  const memoria = crearRepositoriosEnMemoria({ cuentas: [], sobres: [], periodos: [] });
  const app = crearApp({ repos: memoria.repos, verificarToken: () => Promise.resolve(NUEVA) });
  const pedir = (metodo: 'get' | 'post', ruta: string, cuerpo: object = {}) =>
    metodo === 'get'
      ? request(app).get(ruta).set('Authorization', 'Bearer x')
      : request(app).post(ruta).set('Authorization', 'Bearer x').send(cuerpo);
  return { app, memoria, pedir };
}

describe('POST /inicio', () => {
  it('prepara a un usuario nuevo con Por repartir, y repetirlo no duplica nada', async () => {
    const { pedir } = montarAppVacia();
    expect((await pedir('post', '/inicio')).status).toBe(204);
    await pedir('post', '/inicio');
    const periodo = await pedir('post', '/periodos', { inicia: '2025-06-15' });
    const sobres = await pedir('get', `/sobres?periodoId=${texto(periodo, 'id')}`);

    expect(filas(sobres)).toHaveLength(1);
    expect(sobreDeTipo(sobres, 'por_repartir')).toMatchObject({ nombre: 'Por repartir' });
  });
});

describe('POST /cuentas', () => {
  it('crear una tarjeta también crea su Pago de tarjeta', async () => {
    const { pedir } = montarAppVacia();
    await pedir('post', '/inicio');
    const tarjeta = await pedir('post', '/cuentas', { nombre: 'Oro', tipo: 'tarjeta' });
    const periodo = await pedir('post', '/periodos', { inicia: '2025-06-15' });
    const sobres = await pedir('get', `/sobres?periodoId=${texto(periodo, 'id')}`);

    expect(tarjeta.status).toBe(201);
    expect(sobreDeTipo(sobres, 'pago_tarjeta')).toMatchObject({ nombre: 'Pago de Oro', cuentaTarjetaId: texto(tarjeta, 'id') });
  });

  it.each([
    ['un tipo de sistema', { nombre: 'Trampa', tipo: 'capital' }, 400],
    ['un nombre vacío', { nombre: '  ', tipo: 'efectivo' }, 400],
  ])('rechaza %s con 400', async (_caso, cuerpo, estado) => {
    const { pedir } = montarAppVacia();
    expect((await pedir('post', '/cuentas', cuerpo)).status).toBe(estado);
  });

  it('un nombre de cuenta repetido responde 409 NOMBRE_REPETIDO', async () => {
    const { pedir } = montarAppVacia();
    await pedir('post', '/cuentas', { nombre: 'Ana', tipo: 'persona' });
    const repetida = await pedir('post', '/cuentas', { nombre: 'Ana', tipo: 'persona' });

    expect(repetida.status).toBe(409);
    expect(repetida.body).toMatchObject({ codigo: 'NOMBRE_REPETIDO' });
  });
});

describe('POST /sobres', () => {
  it('rechaza una meta negativa con 400 antes de llegar a la base', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/sobres', { nombre: 'Salud', tipo: 'gasto', metaCentavos: '-300000' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ codigo: 'DATOS_INVALIDOS' });
  });

  it('crea un sobre de gasto con su meta en centavos', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/sobres', { nombre: 'Salud', tipo: 'gasto', metaCentavos: '300000' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ tipo: 'gasto' });
  });

  it('no deja crear un Por repartir ni un Pago de tarjeta a mano', async () => {
    const { app } = montarApp();
    expect((await enviar(app, '/sobres', { nombre: 'Otro', tipo: 'por_repartir' })).status).toBe(400);
    expect((await enviar(app, '/sobres', { nombre: 'Otro', tipo: 'pago_tarjeta' })).status).toBe(400);
  });
});

describe('POST /periodos', () => {
  it('sin término ni nombre, termina un día antes del siguiente día de pago y lo nombra por su mes de inicio', async () => {
    const { pedir } = montarAppVacia();
    const respuesta = await pedir('post', '/periodos', { inicia: '2025-06-15' });
    const lista = await pedir('get', '/periodos');

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ inicia: '2025-06-15', termina: '2025-06-30', cerrado: false });
    expect(filas(lista)).toHaveLength(1);
    expect(filas(lista)[0]).toMatchObject({ nombre: 'Junio 2025' });
  });

  it.each([
    ['uno que se encima con otro', { inicia: '2025-07-01' }, 409, 'PERIODOS_SE_SOLAPAN'],
    ['uno que termina antes de empezar', { inicia: '2026-02-10', termina: '2026-02-01' }, 422, 'RANGO_DE_PERIODO_INVALIDO'],
    ['uno con una fecha que no existe', { inicia: '2026-02-30' }, 422, 'FECHA_INVALIDA'],
    ['uno nuevo mientras junio sigue abierto', { inicia: '2025-09-15' }, 409, 'HAY_UN_PERIODO_ABIERTO'],
  ])('rechaza %s', async (_caso, cuerpo, estado, codigo) => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/periodos', cuerpo);

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
  });
});
