import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { cerrarJunioYAbrirJulio, enviar, estadoDeSobre, filas, montarApp } from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

function consultar({ app }: Montado, ruta: string) {
  return request(app).get(ruta).set('Authorization', 'Bearer token-valido');
}

async function mesConMovimientos(montado: Montado): Promise<void> {
  await enviar(montado.app, '/ingresos', {
    fuenteId: 'sueldo',
    cuentaDestinoId: 'debito',
    montoCentavos: '1000000',
    fecha: '2025-06-15',
    descripcion: 'Quincena',
  });
  await enviar(montado.app, '/asignaciones', { sobreId: 'comida', montoCentavos: '400000', fecha: '2025-06-16' });
  await enviar(montado.app, '/asignaciones', { sobreId: 'gatitos', montoCentavos: '100000', fecha: '2025-06-16' });
  await enviar(montado.app, '/gastos', {
    cuentaOrigenId: 'debito',
    sobreId: 'comida',
    montoCentavos: '150000',
    fecha: '2025-06-20',
    descripcion: 'Súper',
  });
}

describe('GET /cuentas', () => {
  it('da cada cuenta propia con su saldo como texto de centavos y sin las de sistema', async () => {
    const montado = montarApp();
    await mesConMovimientos(montado);
    const respuesta = await consultar(montado, '/cuentas');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toContainEqual({
      id: 'debito',
      tipo: 'efectivo',
      nombre: 'debito',
      saldo: '850000',
      diaDeCorte: null,
      diaLimite: null,
      icono: null,
      esInversion: false,
      oculta: false,
      archivada: false,
      entroEstePeriodo: null,
    });
    expect(filas(respuesta).map((cuenta) => cuenta['id'])).not.toContain('gastos');
  });
});

describe('GET /cuentas/:id/movimientos', () => {
  it('lista los movimientos de la cuenta con fecha, descripción y monto, del más reciente al más viejo', async () => {
    const montado = montarApp();
    await mesConMovimientos(montado);
    const respuesta = await consultar(montado, '/cuentas/debito/movimientos');

    const movimientos = filas(respuesta);
    expect(movimientos).toHaveLength(2);
    expect(movimientos[0]).toMatchObject({ fecha: '2025-06-20', descripcion: 'Súper', clase: 'gasto', monto: '-150000' });
    expect(movimientos[1]).toMatchObject({ fecha: '2025-06-15', descripcion: 'Quincena', clase: 'ingreso', monto: '1000000' });
  });

  it('una cuenta de otro usuario responde 404', async () => {
    const respuesta = await consultar(montarApp(), '/cuentas/debito-ajeno/movimientos');
    expect(respuesta.status).toBe(404);
  });
});

describe('GET /sobres', () => {
  it('un sobre de gasto muestra asignado, gastado, lo que falta y lo disponible del periodo', async () => {
    const montado = montarApp();
    await mesConMovimientos(montado);
    const respuesta = await consultar(montado, '/sobres?periodoId=junio');

    expect(estadoDeSobre(respuesta, 'comida')).toEqual({
      tipo: 'gasto',
      asignado: '400000',
      gastado: '150000',
      falta: '0',
      disponible: '250000',
    });
  });

  it('un sobre de ahorro muestra lo aportado en el periodo y lo acumulado', async () => {
    const montado = montarApp();
    await mesConMovimientos(montado);
    const respuesta = await consultar(montado, '/sobres?periodoId=junio');

    expect(estadoDeSobre(respuesta, 'gatitos')).toMatchObject({
      tipo: 'ahorro',
      aportadoEstePeriodo: '100000',
      acumulado: '100000',
    });
  });

  it('Por repartir muestra su saldo', async () => {
    const montado = montarApp();
    await mesConMovimientos(montado);
    const respuesta = await consultar(montado, '/sobres?periodoId=junio');

    expect(estadoDeSobre(respuesta, 'pr')).toEqual({ tipo: 'por_repartir', saldo: '500000' });
  });

  it('ver un periodo pasado no suma lo que pasó en periodos posteriores', async () => {
    const montado = montarApp();
    await mesConMovimientos(montado);
    const julioId = await cerrarJunioYAbrirJulio(montado.app);
    const antes = estadoDeSobre(await consultar(montado, '/sobres?periodoId=junio'), 'comida');
    await enviar(montado.app, '/asignaciones', { sobreId: 'comida', montoCentavos: '70000', fecha: '2025-07-20' });

    expect(estadoDeSobre(await consultar(montado, '/sobres?periodoId=junio'), 'comida')).toEqual(antes);
    expect(estadoDeSobre(await consultar(montado, `/sobres?periodoId=${julioId}`), 'comida')).toMatchObject({ disponible: '70000' });
  });

  it.each([
    ['sin periodo', '/sobres', 400],
    ['con un periodo que no existe', '/sobres?periodoId=nada', 404],
  ])('consultar sobres %s responde %i', async (_caso, ruta, estado) => {
    expect((await consultar(montarApp(), ruta)).status).toBe(estado);
  });
});

describe('GET /sobres/:id/movimientos', () => {
  it('lista los movimientos del sobre con fecha, del más reciente al más viejo, y la descripción del gasto', async () => {
    const montado = montarApp();
    await mesConMovimientos(montado);
    const respuesta = await consultar(montado, '/sobres/comida/movimientos');

    const movimientos = filas(respuesta);
    expect(movimientos).toHaveLength(2);
    expect(movimientos[0]).toMatchObject({ fecha: '2025-06-20', clase: 'gasto', monto: '-150000', descripcion: 'Súper' });
    expect(movimientos[1]).toMatchObject({ fecha: '2025-06-16', clase: 'asignacion', monto: '400000', descripcion: null });
  });
});

describe('GET /periodos', () => {
  it('lista los periodos en orden con su nombre y si están cerrados', async () => {
    const respuesta = await consultar(montarApp(), '/periodos');

    expect(filas(respuesta).map((periodo) => [periodo['id'], periodo['cerrado']])).toEqual([
      ['mayo', true],
      ['junio', false],
    ]);
  });
});
