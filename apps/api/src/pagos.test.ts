import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { descuadreTotal, enviar, filas, montarApp, saldoDeCuenta, saldoDeSobre, texto } from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

async function crearSobre({ app }: Montado, nombre: string): Promise<string> {
  return texto(await enviar(app, '/sobres', { nombre, tipo: 'gasto', metaCentavos: '0' }), 'id');
}

async function crearCategoria({ app }: Montado, nombre: string): Promise<string> {
  return texto(await enviar(app, '/categorias', { nombre }), 'id');
}

const comun = { fecha: '2025-06-20', descripcion: 'Pago' };

async function cenaConAna(montado: Montado, cuentaOrigenId: string) {
  const gastosLibres = await crearSobre(montado, 'Gastos libres');
  const restaurantes = await crearCategoria(montado, 'Restaurantes');
  const respuesta = await enviar(montado.app, '/pagos', {
    ...comun,
    descripcion: 'Cena con Ana',
    cuentaOrigenId,
    montoCentavos: '500000',
    partes: [
      { tipo: 'gasto', montoCentavos: '250000', sobreId: 'comida', categoriaId: restaurantes },
      { tipo: 'prestamo', montoCentavos: '250000', sobreId: gastosLibres, cuentaPersonaId: 'ana' },
    ],
  });
  return { respuesta, gastosLibres, restaurantes };
}

describe('POST /pagos', () => {
  it('una cena de 5,000 con débito: mi mitad es gasto de Comida y la de Ana es préstamo desde Gastos libres', async () => {
    const montado = montarApp();
    const { respuesta, gastosLibres, restaurantes } = await cenaConAna(montado, 'debito');

    expect(respuesta.status).toBe(201);
    expect(montado.memoria.guardadas).toHaveLength(1);
    expect(montado.memoria.guardadas[0]).toMatchObject({ clase: 'pago_dividido', descripcion: 'Cena con Ana' });
    expect(saldoDeCuenta(montado.memoria, 'debito')).toBe(-500_000n);
    expect(saldoDeCuenta(montado.memoria, restaurantes)).toBe(250_000n);
    expect(saldoDeCuenta(montado.memoria, 'ana')).toBe(250_000n);
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(-250_000n);
    expect(saldoDeSobre(montado.memoria, gastosLibres)).toBe(-250_000n);
    expect(saldoDeSobre(montado.memoria, 'pago-tarjeta')).toBe(0n);
    expect(descuadreTotal(montado.memoria)).toBe(0n);
  });

  it('la misma cena con tarjeta: Ana me debe su mitad, su mitad no sale de ningún sobre y solo mi mitad entra a Pago de tarjeta', async () => {
    const montado = montarApp();
    const { gastosLibres } = await cenaConAna(montado, 'tarjeta');

    expect(saldoDeCuenta(montado.memoria, 'tarjeta')).toBe(-500_000n);
    expect(saldoDeCuenta(montado.memoria, 'ana')).toBe(250_000n);
    expect(saldoDeCuenta(montado.memoria, 'debito')).toBe(0n);
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(-250_000n);
    expect(saldoDeSobre(montado.memoria, gastosLibres)).toBe(0n);
    expect(saldoDeSobre(montado.memoria, 'pago-tarjeta')).toBe(250_000n);
    expect(descuadreTotal(montado.memoria)).toBe(0n);
  });

  it('una compra de Walmart con tarjeta se reparte en Despensa, Gastos libres y Comida', async () => {
    const montado = montarApp();
    const despensa = await crearSobre(montado, 'Despensa');
    const gastosLibres = await crearSobre(montado, 'Gastos libres');
    const respuesta = await enviar(montado.app, '/pagos', {
      ...comun,
      descripcion: 'Walmart',
      cuentaOrigenId: 'tarjeta',
      montoCentavos: '250000',
      partes: [
        { tipo: 'gasto', montoCentavos: '150000', sobreId: despensa },
        { tipo: 'gasto', montoCentavos: '50000', sobreId: gastosLibres },
        { tipo: 'gasto', montoCentavos: '50000', sobreId: 'comida' },
      ],
    });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(montado.memoria, 'tarjeta')).toBe(-250_000n);
    expect(saldoDeCuenta(montado.memoria, 'gastos')).toBe(250_000n);
    expect(saldoDeSobre(montado.memoria, despensa)).toBe(-150_000n);
    expect(saldoDeSobre(montado.memoria, gastosLibres)).toBe(-50_000n);
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(-50_000n);
    expect(saldoDeSobre(montado.memoria, 'pago-tarjeta')).toBe(250_000n);
    expect(descuadreTotal(montado.memoria)).toBe(0n);
  });

  it('revertir un pago dividido deshace todas sus partes de una vez', async () => {
    const montado = montarApp();
    const { respuesta, gastosLibres, restaurantes } = await cenaConAna(montado, 'tarjeta');
    const reversa = await enviar(montado.app, `/transacciones/${texto(respuesta, 'transaccionId')}/reversa`, {
      fecha: '2025-06-21',
    });

    expect(reversa.status).toBe(201);
    for (const cuenta of ['tarjeta', 'ana', restaurantes]) {
      expect(saldoDeCuenta(montado.memoria, cuenta)).toBe(0n);
    }
    for (const sobre of ['comida', gastosLibres, 'pago-tarjeta']) {
      expect(saldoDeSobre(montado.memoria, sobre)).toBe(0n);
    }
  });

  it('con la misma clave de idempotencia, el segundo envío devuelve el mismo pago y no lo duplica', async () => {
    const { app, memoria } = montarApp();
    const pago = {
      ...comun,
      cuentaOrigenId: 'debito',
      montoCentavos: '1000',
      partes: [{ tipo: 'gasto', montoCentavos: '1000', sobreId: 'comida' }],
    };
    const primero = await enviar(app, '/pagos', pago, 'clave-1');
    const segundo = await enviar(app, '/pagos', pago, 'clave-1');

    expect(segundo.body).toEqual(primero.body);
    expect(memoria.guardadas).toHaveLength(1);
  });

  it.each([
    [
      'partes que no suman el total',
      { montoCentavos: '1000', partes: [{ tipo: 'gasto', montoCentavos: '900', sobreId: 'comida' }] },
      'PARTES_NO_SUMAN_EL_TOTAL',
    ],
    [
      'un gasto que sale del Pago de tarjeta',
      { partes: [{ tipo: 'gasto', montoCentavos: '1000', sobreId: 'pago-tarjeta' }] },
      'SOBRE_NO_ADMITE_GASTOS',
    ],
    [
      'un préstamo a una cuenta que no es de persona',
      { partes: [{ tipo: 'prestamo', montoCentavos: '1000', sobreId: 'comida', cuentaPersonaId: 'efectivo' }] },
      'CUENTA_NO_ES_PERSONA',
    ],
    ['un pago desde una cuenta que no puede pagar', { cuentaOrigenId: 'sueldo' }, 'CUENTA_NO_PUEDE_PAGAR'],
    [
      'una categoría que no es cuenta de gasto',
      { partes: [{ tipo: 'gasto', montoCentavos: '1000', sobreId: 'comida', categoriaId: 'ana' }] },
      'CUENTA_NO_ES_CATEGORIA_DE_GASTO',
    ],
  ])('rechaza %s con 422 y no guarda nada', async (_caso, cambio, codigo) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/pagos', {
      ...comun,
      cuentaOrigenId: 'debito',
      montoCentavos: '1000',
      partes: [{ tipo: 'gasto', montoCentavos: '1000', sobreId: 'comida' }],
      ...cambio,
    });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.guardadas).toHaveLength(0);
  });

  it.each([
    ['sin partes', []],
    ['con 21 partes', Array.from({ length: 21 }, () => ({ tipo: 'gasto', montoCentavos: '1', sobreId: 'comida' }))],
    ['con una parte de tipo desconocido', [{ tipo: 'regalo', montoCentavos: '1000', sobreId: 'comida' }]],
    ['con un préstamo sin persona', [{ tipo: 'prestamo', montoCentavos: '1000', sobreId: 'comida' }]],
  ])('rechaza un pago %s con 400', async (_caso, partes) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/pagos', { ...comun, cuentaOrigenId: 'debito', montoCentavos: '1000', partes });

    expect(respuesta.status).toBe(400);
    expect(memoria.guardadas).toHaveLength(0);
  });
});

describe('POST /pagos con notas por parte', () => {
  function movimientosDe({ app }: Montado, cuentaId: string) {
    return request(app).get(`/cuentas/${cuentaId}/movimientos`).set('Authorization', 'Bearer token-valido');
  }

  async function ticketDe1200(montado: Montado, notasDeComida: unknown) {
    const despensa = await crearCategoria(montado, 'Despensa');
    const comida = await crearCategoria(montado, 'Comida');
    const respuesta = await enviar(montado.app, '/pagos', {
      ...comun,
      descripcion: 'Walmart',
      cuentaOrigenId: 'debito',
      montoCentavos: '120000',
      partes: [
        { tipo: 'gasto', montoCentavos: '65000', sobreId: 'comida', categoriaId: comida, notas: notasDeComida },
        { tipo: 'gasto', montoCentavos: '55000', sobreId: 'comida', categoriaId: despensa, notas: 'Jabón y papel' },
      ],
    });
    return { respuesta, despensa, comida };
  }

  it('cada parte guarda su propia nota y se ve en los movimientos de su categoría', async () => {
    const montado = montarApp();
    const { respuesta, despensa, comida } = await ticketDe1200(montado, 'Pollo y tortillas');

    expect(respuesta.status).toBe(201);
    expect(filas(await movimientosDe(montado, comida))[0]).toMatchObject({ notasDeLaParte: 'Pollo y tortillas' });
    expect(filas(await movimientosDe(montado, despensa))[0]).toMatchObject({ notasDeLaParte: 'Jabón y papel' });
    expect(filas(await movimientosDe(montado, 'debito'))[0]).toMatchObject({ notasDeLaParte: null });
  });

  it('una nota de parte en blanco se guarda como sin nota', async () => {
    const montado = montarApp();
    const { comida } = await ticketDe1200(montado, '   ');

    expect(filas(await movimientosDe(montado, comida))[0]).toMatchObject({ notasDeLaParte: null });
  });

  it('la nota de una parte de préstamo se ve en los movimientos de la persona', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/pagos', {
      ...comun,
      cuentaOrigenId: 'debito',
      montoCentavos: '1000',
      partes: [{ tipo: 'prestamo', montoCentavos: '1000', sobreId: 'comida', cuentaPersonaId: 'ana', notas: 'Su café' }],
    });

    expect(filas(await movimientosDe(montado, 'ana'))[0]).toMatchObject({ notasDeLaParte: 'Su café' });
  });

  it('una nota de parte de más de 2000 caracteres responde 400 y no guarda nada', async () => {
    const montado = montarApp();
    const { respuesta } = await ticketDe1200(montado, 'a'.repeat(2001));

    expect(respuesta.status).toBe(400);
    expect(montado.memoria.guardadas).toHaveLength(0);
  });

  it('revertir un pago no copia las notas de sus partes a la reversa', async () => {
    const montado = montarApp();
    const { respuesta, comida } = await ticketDe1200(montado, 'Pollo y tortillas');
    await enviar(montado.app, `/transacciones/${texto(respuesta, 'transaccionId')}/reversa`, { fecha: '2025-06-21' });

    const notas = filas(await movimientosDe(montado, comida)).map((fila) => fila['notasDeLaParte']);

    expect(notas).toHaveLength(2);
    expect(notas).toContain('Pollo y tortillas');
    expect(notas).toContain(null);
  });
});
