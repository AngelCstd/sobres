import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { type AppDePrueba, descuadreTotal, enviar, filas, montarApp, saldoDeSobre } from './pruebas/escenario-http.js';

function consultar(app: AppDePrueba, ruta: string) {
  return request(app).get(ruta).set('Authorization', 'Bearer token-valido');
}

async function conQuincena(app: AppDePrueba) {
  await enviar(app, '/ingresos', {
    fuenteId: 'sueldo',
    cuentaDestinoId: 'debito',
    montoCentavos: '1000000',
    fecha: '2025-06-15',
    descripcion: 'Quincena',
  });
}

async function saldoDeCuenta(app: AppDePrueba, cuentaId: string): Promise<unknown> {
  return filas(await consultar(app, '/cuentas')).find((cuenta) => cuenta['id'] === cuentaId)?.['saldo'];
}

describe('POST /ajustes en efectivo o débito', () => {
  it('si falta dinero, deja la cuenta en el saldo real y lo saca de Por repartir como gasto en Ajuste', async () => {
    const { app, memoria } = montarApp();
    await conQuincena(app);
    const respuesta = await enviar(app, '/ajustes', { cuentaId: 'debito', saldoRealCentavos: '990000' });

    expect(respuesta.status).toBe(201);
    expect(await saldoDeCuenta(app, 'debito')).toBe('990000');
    expect(saldoDeSobre(memoria, 'pr')).toBe(990_000n);
    expect(filas(await consultar(app, '/categorias?periodoId=junio'))).toContainEqual(
      expect.objectContaining({ nombre: 'Ajuste', gastado: '10000', sinCategoria: false }),
    );
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('si falta dinero y se elige un sobre, el faltante sale de ese sobre', async () => {
    const { app, memoria } = montarApp();
    await conQuincena(app);
    await enviar(app, '/asignaciones', { sobreId: 'comida', montoCentavos: '300000', fecha: '2025-06-15' });
    await enviar(app, '/ajustes', { cuentaId: 'debito', saldoRealCentavos: '990000', sobreId: 'comida' });

    expect(saldoDeSobre(memoria, 'comida')).toBe(290_000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(700_000n);
  });

  it('si sobra dinero, entra a Por repartir desde la fuente Ajuste y cuenta en lo que entró', async () => {
    const { app, memoria } = montarApp();
    await conQuincena(app);
    await enviar(app, '/ajustes', { cuentaId: 'debito', saldoRealCentavos: '1010000' });

    expect(await saldoDeCuenta(app, 'debito')).toBe('1010000');
    expect(saldoDeSobre(memoria, 'pr')).toBe(1_010_000n);
    expect((await consultar(app, '/periodos/junio/resumen')).body).toMatchObject({ entro: '1010000' });
  });

  it('se guarda con la fecha de hoy, en el periodo abierto y como clase ajuste', async () => {
    const { app, memoria } = montarApp();
    await conQuincena(app);
    await enviar(app, '/ajustes', { cuentaId: 'debito', saldoRealCentavos: '990000', notas: 'No cuadraba con el banco' });

    expect(memoria.guardadas.at(-1)).toMatchObject({
      clase: 'ajuste',
      fecha: '2025-06-20',
      periodoId: 'junio',
      descripcion: 'Ajuste de saldo',
      notas: 'No cuadraba con el banco',
    });
  });

  it('con la misma clave de idempotencia no se ajusta dos veces', async () => {
    const { app, memoria } = montarApp();
    await conQuincena(app);
    await enviar(app, '/ajustes', { cuentaId: 'debito', saldoRealCentavos: '990000' }, 'ajuste-1');
    await enviar(app, '/ajustes', { cuentaId: 'debito', saldoRealCentavos: '990000' }, 'ajuste-1');

    expect(memoria.guardadas.filter((operacion) => operacion.clase === 'ajuste')).toHaveLength(1);
  });
});

describe('POST /ajustes en tarjeta', () => {
  it('si debes más de lo registrado, es un gasto con la tarjeta: Pago de tarjeta sube y Por repartir baja', async () => {
    const { app, memoria } = montarApp();
    await conQuincena(app);
    await enviar(app, '/ajustes', { cuentaId: 'tarjeta', saldoRealCentavos: '-5000' });

    expect(await saldoDeCuenta(app, 'tarjeta')).toBe('-5000');
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(5_000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(995_000n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('si debes menos, lo apartado de más en Pago de tarjeta regresa a Por repartir', async () => {
    const { app, memoria } = montarApp();
    await conQuincena(app);
    await enviar(app, '/gastos', {
      cuentaOrigenId: 'tarjeta',
      sobreId: 'comida',
      montoCentavos: '3500',
      fecha: '2025-06-20',
      descripcion: 'Súper',
    });
    await enviar(app, '/ajustes', { cuentaId: 'tarjeta', saldoRealCentavos: '-1000' });

    expect(await saldoDeCuenta(app, 'tarjeta')).toBe('-1000');
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(1_000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(1_002_500n);
  });
});

describe('POST /ajustes: rechazos', () => {
  it.each([
    ['el saldo real es igual al registrado', { cuentaId: 'debito', saldoRealCentavos: '0' }, 422, 'SIN_DIFERENCIA'],
    ['la cuenta es de una persona', { cuentaId: 'ana', saldoRealCentavos: '100' }, 422, 'CUENTA_NO_SE_AJUSTA'],
    ['la cuenta es de otro usuario', { cuentaId: 'debito-ajeno', saldoRealCentavos: '100' }, 404, 'CUENTA_NO_ENCONTRADA'],
    ['el faltante sale del Pago de tarjeta', { cuentaId: 'debito', saldoRealCentavos: '-100', sobreId: 'pago-tarjeta' }, 422, 'SOBRE_NO_PUEDE_DAR_DINERO'],
  ])('responde error si %s', async (_caso, cuerpo, estado, codigo) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/ajustes', cuerpo);

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.guardadas).toHaveLength(0);
  });

  it('no acepta fecha: el ajuste siempre es con el saldo de hoy', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/ajustes', { cuentaId: 'debito', saldoRealCentavos: '100', fecha: '2025-06-16' });

    expect(respuesta.status).toBe(400);
  });
});
