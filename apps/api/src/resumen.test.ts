import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { cerrarJunioYAbrirJulio, enviar, montarApp, type OpcionesDelEscenario, texto } from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

function consultar({ app }: Montado, ruta: string) {
  return request(app).get(ruta).set('Authorization', 'Bearer token-valido');
}

function cuerpo(respuesta: { body: unknown }): Record<string, unknown> {
  return respuesta.body as Record<string, unknown>;
}

const comun = { fecha: '2025-06-20', descripcion: 'Prueba' };

async function conSueldo(opciones: OpcionesDelEscenario = {}): Promise<Montado> {
  const montado = montarApp(opciones);
  await enviar(montado.app, '/ingresos', {
    ...comun,
    descripcion: 'Sueldo',
    fuenteId: 'sueldo',
    cuentaDestinoId: 'debito',
    montoCentavos: '1000000',
  });
  return montado;
}

function asignar({ app }: Montado, sobreId: string, montoCentavos: string) {
  return enviar(app, '/asignaciones', { sobreId, montoCentavos, fecha: '2025-06-20' });
}

function gastar({ app }: Montado, cuentaOrigenId: string, montoCentavos: string, extra: object = {}) {
  return enviar(app, '/gastos', { ...comun, descripcion: 'Súper', cuentaOrigenId, sobreId: 'comida', montoCentavos, ...extra });
}

describe('GET /resumen', () => {
  it('trae el periodo abierto con lo que queda de días, en curso', async () => {
    const montado = await conSueldo();
    const respuesta = await consultar(montado, '/resumen');

    expect(respuesta.status).toBe(200);
    expect(cuerpo(respuesta)['periodo']).toEqual({
      id: 'junio',
      nombre: 'junio',
      inicia: '2025-06-15',
      termina: '2025-07-14',
      hoy: '2025-06-20',
      diasQueQuedan: 24,
      estado: 'en_curso',
    });
  });

  it('tienes resta la deuda de tarjetas al efectivo y débito', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '300000');
    await gastar(montado, 'tarjeta', '120000');

    expect(cuerpo(await consultar(montado, '/resumen'))['dinero']).toEqual({
      efectivoYDebito: '1000000',
      deudaDeTarjetas: '120000',
      tienes: '880000',
      enCuentasOcultas: '0',
    });
  });

  it('por repartir sale en cero cuando todo tiene sobre', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '1000000');

    expect(cuerpo(await consultar(montado, '/resumen'))['porRepartir']).toBe('0');
  });

  it('un sobre que gastó más de lo que tenía aparece primero como en negativo', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '100000');
    await gastar(montado, 'debito', '115000');
    await enviar(montado.app, '/prestamos', {
      ...comun,
      cuentaOrigenId: 'debito',
      cuentaPersonaId: 'ana',
      sobreOrigenId: 'pr',
      montoCentavos: '45000',
    });

    const avisos = cuerpo(await consultar(montado, '/resumen'))['avisos'];

    expect(avisos).toEqual([
      { tipo: 'sobre_en_negativo', sobreId: 'comida', nombre: 'comida', disponible: '-15000' },
      { tipo: 'te_deben', cuentaId: 'ana', nombre: 'ana', monto: '45000' },
    ]);
  });

  it('un sobre al 10% de lo asignado aparece como por acabarse', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '300000');
    await gastar(montado, 'debito', '270000');

    expect(cuerpo(await consultar(montado, '/resumen'))['avisos']).toEqual([
      { tipo: 'sobre_por_acabarse', sobreId: 'comida', nombre: 'comida', disponible: '30000', asignado: '300000' },
    ]);
  });

  async function tarjetaConCorteEl18(saldoInicialDeLaTarjeta: string | null): Promise<Montado> {
    const montado = await conSueldo({ hoy: '2025-06-26' });
    await request(montado.app)
      .put('/tarjetas/tarjeta/dias')
      .set('Authorization', 'Bearer token-valido')
      .send({ diaDeCorte: 18, diaLimite: 3 });
    if (saldoInicialDeLaTarjeta !== null) {
      await enviar(montado.app, '/inicio', {});
      await enviar(montado.app, '/saldo-inicial', {
        fecha: '2025-06-16',
        saldos: [{ cuentaId: 'tarjeta', montoCentavos: saldoInicialDeLaTarjeta }],
      });
    }
    await asignar(montado, 'comida', '300000');
    await gastar(montado, 'tarjeta', '120000', { fecha: '2025-06-16' });
    return montado;
  }

  it('la tarjeta a 7 días de la fecha límite con faltante por apartar aparece como aviso', async () => {
    const montado = await tarjetaConCorteEl18('-300000');

    expect(cuerpo(await consultar(montado, '/resumen'))['avisos']).toContainEqual({
      tipo: 'pago_de_tarjeta',
      cuentaId: 'tarjeta',
      nombre: 'tarjeta',
      fechaLimite: '2025-07-03',
      diasQueQuedan: 7,
      debes: '420000',
      apartado: '120000',
    });
  });

  it('la tarjeta con todo lo del corte apartado no aparece como aviso', async () => {
    const montado = await tarjetaConCorteEl18(null);

    expect(cuerpo(await consultar(montado, '/resumen'))['avisos']).toEqual([]);
  });

  it('sin pendientes la lista de avisos viene vacía', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '300000');

    expect(cuerpo(await consultar(montado, '/resumen'))['avisos']).toEqual([]);
  });

  it('los últimos movimientos son 4, de todas las cuentas, el más nuevo primero', async () => {
    const montado = await conSueldo();
    await gastar(montado, 'debito', '100', { fecha: '2025-06-16', descripcion: 'Primero' });
    await gastar(montado, 'tarjeta', '200', { fecha: '2025-06-18', descripcion: 'Segundo' });
    await gastar(montado, 'efectivo', '300', { fecha: '2025-06-21', descripcion: 'Tercero' });
    await gastar(montado, 'debito', '400', { fecha: '2025-06-21', descripcion: 'Cuarto' });

    const ultimos = cuerpo(await consultar(montado, '/resumen'))['ultimosMovimientos'] as Record<string, unknown>[];

    expect(ultimos.map((movimiento) => movimiento['descripcion'])).toEqual(['Cuarto', 'Tercero', 'Sueldo', 'Segundo']);
    expect(ultimos[0]).toMatchObject({
      fecha: '2025-06-21',
      clase: 'gasto',
      monto: '-400',
      cuenta: { id: 'debito', nombre: 'debito', tipo: 'efectivo' },
      categoria: null,
    });
    expect(ultimos[2]).toMatchObject({ clase: 'ingreso', monto: '1000000' });
  });

  it('un gasto con categoría trae su color y su ícono en los últimos movimientos', async () => {
    const montado = await conSueldo();
    const despensa = texto(await enviar(montado.app, '/categorias', { nombre: 'Despensa', color: 'salvia', icono: '🥦' }), 'id');
    await gastar(montado, 'debito', '120000', { categoriaId: despensa });

    const ultimos = cuerpo(await consultar(montado, '/resumen'))['ultimosMovimientos'] as unknown[];

    expect(ultimos[0]).toMatchObject({ categoria: { id: despensa, nombre: 'Despensa', color: 'salvia', icono: '🥦' } });
  });

  it('una transacción revertida y su reversa no salen en los últimos movimientos', async () => {
    const montado = await conSueldo();
    const gasto = await gastar(montado, 'debito', '500', { descripcion: 'Error' });
    await enviar(montado.app, `/transacciones/${texto(gasto, 'transaccionId')}/reversa`, { fecha: '2025-06-21' });

    const ultimos = cuerpo(await consultar(montado, '/resumen'))['ultimosMovimientos'] as Record<string, unknown>[];

    expect(ultimos.map((movimiento) => movimiento['descripcion'])).toEqual(['Sueldo']);
  });

  it('un periodo vencido sin cerrar sale como terminado con cero días', async () => {
    const montado = await conSueldo({ hoy: '2025-07-20' });

    expect(cuerpo(await consultar(montado, '/resumen'))['periodo']).toMatchObject({ estado: 'terminado', diasQueQuedan: 0 });
  });

  it('sin periodo abierto responde 404 SIN_PERIODO_ABIERTO', async () => {
    const respuesta = await consultar(montarApp({ sinPeriodos: true }), '/resumen');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toMatchObject({ codigo: 'SIN_PERIODO_ABIERTO' });
  });
});

describe('GET /periodos/:periodoId/resumen', () => {
  it('entró suma solo los ingresos del periodo, no cobros ni préstamos pedidos', async () => {
    const montado = await conSueldo();
    await enviar(montado.app, '/cobros', { ...comun, cuentaEfectivoId: 'debito', cuentaPersonaId: 'ana', montoCentavos: '5000' });

    const respuesta = await consultar(montado, '/periodos/junio/resumen');

    expect(respuesta.status).toBe(200);
    expect(cuerpo(respuesta)['entro']).toBe('1000000');
  });

  it('un ingreso revertido ya no cuenta como entrada', async () => {
    const montado = await conSueldo();
    const ingreso = await enviar(montado.app, '/ingresos', {
      ...comun,
      fuenteId: 'sueldo',
      cuentaDestinoId: 'debito',
      montoCentavos: '700',
    });
    await enviar(montado.app, `/transacciones/${texto(ingreso, 'transaccionId')}/reversa`, { fecha: '2025-06-21' });

    expect(cuerpo(await consultar(montado, '/periodos/junio/resumen'))['entro']).toBe('1000000');
  });

  it('gastaste no cuenta pagos de tarjeta ni préstamos', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '300000');
    await gastar(montado, 'tarjeta', '120000');
    await enviar(montado.app, '/transferencias', {
      ...comun,
      cuentaOrigenId: 'debito',
      cuentaDestinoId: 'tarjeta',
      montoCentavos: '120000',
    });
    await enviar(montado.app, '/prestamos', {
      ...comun,
      cuentaOrigenId: 'debito',
      cuentaPersonaId: 'ana',
      sobreOrigenId: 'comida',
      montoCentavos: '45000',
    });

    const resumen = cuerpo(await consultar(montado, '/periodos/junio/resumen'));

    expect(resumen['gastaste']).toBe('120000');
    expect(resumen['porSobre']).toEqual([{ sobreId: 'comida', nombre: 'comida', gastado: '120000' }]);
  });

  it('una devolución resta de gastaste y de su categoría', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '300000');
    const gasto = await gastar(montado, 'debito', '100000');
    await enviar(montado.app, '/devoluciones', {
      transaccionId: texto(gasto, 'transaccionId'),
      sobreId: 'comida',
      montoCentavos: '30000',
      fecha: '2025-06-21',
    });

    const resumen = cuerpo(await consultar(montado, '/periodos/junio/resumen'));

    expect(resumen['gastaste']).toBe('70000');
    expect(resumen['porCategoria']).toEqual([
      { categoriaId: null, nombre: 'Sin categoría', color: null, icono: null, gastado: '70000' },
    ]);
  });

  it('las partes de un pago dividido cuentan en su categoría, la mayor primero', async () => {
    const montado = await conSueldo();
    const despensa = texto(await enviar(montado.app, '/categorias', { nombre: 'Despensa', color: 'salvia', icono: '🥦' }), 'id');
    const comida = texto(await enviar(montado.app, '/categorias', { nombre: 'Comida' }), 'id');
    await enviar(montado.app, '/pagos', {
      ...comun,
      cuentaOrigenId: 'debito',
      montoCentavos: '120000',
      partes: [
        { tipo: 'gasto', montoCentavos: '55000', sobreId: 'comida', categoriaId: comida },
        { tipo: 'gasto', montoCentavos: '65000', sobreId: 'comida', categoriaId: despensa },
      ],
    });

    expect(cuerpo(await consultar(montado, '/periodos/junio/resumen'))['porCategoria']).toEqual([
      { categoriaId: despensa, nombre: 'Despensa', color: 'salvia', icono: '🥦', gastado: '65000' },
      { categoriaId: comida, nombre: 'Comida', color: null, icono: null, gastado: '55000' },
    ]);
  });

  it('un periodo cerrado sale como cerrado y conserva lo que se gastó en él', async () => {
    const montado = await conSueldo();
    await asignar(montado, 'comida', '300000');
    await gastar(montado, 'debito', '1000');
    await cerrarJunioYAbrirJulio(montado.app);

    const resumen = cuerpo(await consultar(montado, '/periodos/junio/resumen'));

    expect(resumen['periodo']).toMatchObject({ estado: 'cerrado', diasQueQuedan: 0 });
    expect(resumen['gastaste']).toBe('1000');
  });

  it('un periodo de otro usuario o que no existe responde 404', async () => {
    const respuesta = await consultar(montarApp(), '/periodos/no-existe/resumen');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toMatchObject({ codigo: 'PERIODO_NO_ENCONTRADO' });
  });
});
