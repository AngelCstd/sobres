import { describe, expect, it } from 'vitest';
import {
  cerrarJunioYAbrirJulio,
  descuadreTotal,
  enviar,
  montarApp,
  saldoDeCuenta,
  saldoDeSobre,
  texto,
} from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

async function gasto(montado: Montado, cuentaOrigenId: string, montoCentavos = '100000'): Promise<string> {
  const respuesta = await enviar(montado.app, '/gastos', {
    cuentaOrigenId,
    sobreId: 'comida',
    montoCentavos,
    fecha: '2025-06-18',
    descripcion: 'Liverpool',
  });
  return texto(respuesta, 'transaccionId');
}

function devolver(montado: Montado, transaccionId: string, cambios: object = {}, clave?: string) {
  return enviar(
    montado.app,
    '/devoluciones',
    { transaccionId, sobreId: 'comida', montoCentavos: '30000', fecha: '2025-06-22', ...cambios },
    clave,
  );
}

async function compraDividida(montado: Montado): Promise<{ transaccionId: string; chucherias: string }> {
  const chucherias = texto(await enviar(montado.app, '/categorias', { nombre: 'Chucherías' }), 'id');
  const respuesta = await enviar(montado.app, '/pagos', {
    cuentaOrigenId: 'tarjeta',
    montoCentavos: '200000',
    fecha: '2025-06-18',
    descripcion: 'Walmart',
    partes: [
      { tipo: 'gasto', montoCentavos: '150000', sobreId: 'comida', categoriaId: 'gastos' },
      { tipo: 'gasto', montoCentavos: '50000', sobreId: 'gatitos', categoriaId: chucherias },
    ],
  });
  return { transaccionId: texto(respuesta, 'transaccionId'), chucherias };
}

describe('POST /devoluciones', () => {
  it('devolver 300 de una compra de 1,000 con tarjeta regresa 300 al sobre y baja lo mismo del Pago de tarjeta', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    const respuesta = await devolver(montado, original);

    expect(respuesta.status).toBe(201);
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(-70_000n);
    expect(saldoDeSobre(montado.memoria, 'pago-tarjeta')).toBe(70_000n);
    expect(saldoDeCuenta(montado.memoria, 'tarjeta')).toBe(-70_000n);
    expect(saldoDeCuenta(montado.memoria, 'gastos')).toBe(70_000n);
    expect(descuadreTotal(montado.memoria)).toBe(0n);
  });

  it('devolver parte de una compra con débito regresa el dinero al débito y al sobre', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'debito');
    await devolver(montado, original, { montoCentavos: '40000' });

    expect(saldoDeCuenta(montado.memoria, 'debito')).toBe(-60_000n);
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(-60_000n);
    expect(descuadreTotal(montado.memoria)).toBe(0n);
  });

  it('sin descripción, la devolución se describe con la compra original', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    await devolver(montado, original);

    expect(montado.memoria.guardadas[1]).toMatchObject({ clase: 'devolucion', descripcion: 'Devolución: Liverpool', relacionadaId: original });
  });

  it('se pueden hacer varias devoluciones hasta completar la compra, y ni un centavo más', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    const primera = await devolver(montado, original, { montoCentavos: '30000' });
    const segunda = await devolver(montado, original, { montoCentavos: '70000' });
    const tercera = await devolver(montado, original, { montoCentavos: '1' });

    expect([primera.status, segunda.status, tercera.status]).toEqual([201, 201, 422]);
    expect(tercera.body).toMatchObject({ codigo: 'DEVOLUCION_EXCEDE_LO_GASTADO' });
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(0n);
  });

  it('en un pago dividido, la devolución regresa al sobre y sale de la categoría que elijo', async () => {
    const montado = montarApp();
    const { transaccionId, chucherias } = await compraDividida(montado);
    const respuesta = await devolver(montado, transaccionId, { sobreId: 'gatitos', categoriaId: chucherias, montoCentavos: '50000' });

    expect(respuesta.status).toBe(201);
    expect(saldoDeSobre(montado.memoria, 'gatitos')).toBe(0n);
    expect(saldoDeCuenta(montado.memoria, chucherias)).toBe(0n);
    expect(saldoDeSobre(montado.memoria, 'pago-tarjeta')).toBe(150_000n);
    expect(descuadreTotal(montado.memoria)).toBe(0n);
  });

  it('en un pago dividido con varias categorías, pedir la devolución sin categoría responde 422', async () => {
    const montado = montarApp();
    const { transaccionId } = await compraDividida(montado);
    const respuesta = await devolver(montado, transaccionId, { sobreId: 'gatitos' });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'FALTA_CATEGORIA_DE_LA_DEVOLUCION' });
  });

  it('una devolución con fecha de julio queda en julio aunque la compra fuera en junio', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    const julio = await cerrarJunioYAbrirJulio(montado.app, { comida: 'pasar_al_siguiente_periodo' });
    const respuesta = await devolver(montado, original, { fecha: '2025-07-20' });

    expect(respuesta.body).toMatchObject({ periodoId: julio, capturaTardia: false });
  });

  it('un gasto con devoluciones no se revierte hasta revertir sus devoluciones', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    const devolucion = texto(await devolver(montado, original), 'transaccionId');
    const antes = await enviar(montado.app, `/transacciones/${original}/reversa`, {});
    await enviar(montado.app, `/transacciones/${devolucion}/reversa`, {});
    const despues = await enviar(montado.app, `/transacciones/${original}/reversa`, {});

    expect(antes.status).toBe(409);
    expect(antes.body).toMatchObject({ codigo: 'TRANSACCION_CON_DEVOLUCIONES' });
    expect(despues.status).toBe(201);
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(0n);
    expect(descuadreTotal(montado.memoria)).toBe(0n);
  });

  it('una devolución revertida deja otra vez disponible lo que había regresado', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    const devolucion = texto(await devolver(montado, original, { montoCentavos: '100000' }), 'transaccionId');
    await enviar(montado.app, `/transacciones/${devolucion}/reversa`, {});

    expect((await devolver(montado, original, { montoCentavos: '100000' })).status).toBe(201);
  });

  it('con la misma clave de idempotencia no se registra dos veces', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    await devolver(montado, original, {}, 'devolucion-1');
    await devolver(montado, original, {}, 'devolucion-1');

    expect(montado.memoria.guardadas).toHaveLength(2);
  });

  it.each([
    ['a un sobre del que no salió la compra', { sobreId: 'gatitos' }, 422, 'SOBRE_NO_ESTA_EN_EL_GASTO'],
    ['desde una categoría que no es de la compra', { categoriaId: 'debito' }, 422, 'CATEGORIA_NO_ESTA_EN_EL_GASTO'],
    ['por más de lo que costó', { montoCentavos: '100001' }, 422, 'DEVOLUCION_EXCEDE_LO_GASTADO'],
    ['de una compra que no existe', { transaccionId: 'no-existe' }, 404, 'TRANSACCION_NO_ENCONTRADA'],
  ])('rechaza una devolución %s sin guardar nada', async (_caso, cambios, estado, codigo) => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    const respuesta = await devolver(montado, original, cambios);

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(montado.memoria.guardadas).toHaveLength(1);
  });

  it('rechaza devolver algo que no es un gasto, como un ingreso', async () => {
    const montado = montarApp();
    const ingreso = await enviar(montado.app, '/ingresos', {
      fuenteId: 'sueldo',
      cuentaDestinoId: 'debito',
      montoCentavos: '100000',
      fecha: '2025-06-15',
      descripcion: 'Quincena',
    });
    const respuesta = await devolver(montado, texto(ingreso, 'transaccionId'));

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'SOLO_SE_DEVUELVE_UN_GASTO' });
  });

  it('rechaza devolver una compra ya revertida', async () => {
    const montado = montarApp();
    const original = await gasto(montado, 'tarjeta');
    await enviar(montado.app, `/transacciones/${original}/reversa`, {});
    const respuesta = await devolver(montado, original);

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'TRANSACCION_YA_REVERTIDA' });
  });

  it('pedir sin sobre responde 400 y dice qué campo', async () => {
    const montado = montarApp();
    const respuesta = await enviar(montado.app, '/devoluciones', { transaccionId: 'x', montoCentavos: '100', fecha: '2025-06-20' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ campos: ['sobreId'] });
  });
});
