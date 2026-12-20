import { describe, expect, it } from 'vitest';
import { descuadreTotal, enviar, montarApp, saldoDeCuenta, saldoDeSobre, texto } from './pruebas/escenario-http.js';

const conAna = {
  cuentaEfectivoId: 'debito',
  cuentaPersonaId: 'ana',
  montoCentavos: '200000',
  fecha: '2025-06-20',
  descripcion: 'Ana',
};

const prestamoAAna = {
  cuentaOrigenId: 'debito',
  cuentaPersonaId: 'ana',
  montoCentavos: '200000',
  fecha: '2025-06-20',
  descripcion: 'Ana',
};

describe('POST /prestamos', () => {
  it('prestarle a Ana desde Comida saca el dinero del débito y del sobre, y Ana me debe', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/prestamos', { ...prestamoAAna, sobreOrigenId: 'comida' });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'debito')).toBe(-200_000n);
    expect(saldoDeCuenta(memoria, 'ana')).toBe(200_000n);
    expect(saldoDeSobre(memoria, 'comida')).toBe(-200_000n);
  });

  it('prestar con la tarjeta sin sobre: Ana me debe, la tarjeta debe más y ningún sobre se mueve', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/prestamos', { ...prestamoAAna, cuentaOrigenId: 'tarjeta' });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'tarjeta')).toBe(-200_000n);
    expect(saldoDeCuenta(memoria, 'ana')).toBe(200_000n);
    expect(saldoDeCuenta(memoria, 'debito')).toBe(0n);
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(memoria.guardadas[0]?.movimientosPresupuesto).toEqual([]);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('prestar con la tarjeta ignora el sobre si llega uno: Comida y Pago de tarjeta no se mueven', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/prestamos', { ...prestamoAAna, cuentaOrigenId: 'tarjeta', sobreOrigenId: 'comida' });

    expect(respuesta.status).toBe(201);
    expect(saldoDeSobre(memoria, 'comida')).toBe(0n);
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
  });

  it('deshacer un préstamo con tarjeta deja a Ana y a la tarjeta en cero', async () => {
    const { app, memoria } = montarApp();
    const prestamo = await enviar(app, '/prestamos', { ...prestamoAAna, cuentaOrigenId: 'tarjeta' });
    const transaccionId = texto(prestamo, 'transaccionId');
    const respuesta = await enviar(app, `/transacciones/${transaccionId}/reversa`, { fecha: '2025-06-21' });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'ana')).toBe(0n);
    expect(saldoDeCuenta(memoria, 'tarjeta')).toBe(0n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('cuando Ana paga lo que le presté con tarjeta, entra a Por repartir y Pago de tarjeta sigue igual', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/prestamos', { ...prestamoAAna, cuentaOrigenId: 'tarjeta' });
    await enviar(app, '/cobros', conAna);

    expect(saldoDeCuenta(memoria, 'ana')).toBe(0n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(200_000n);
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('también se puede prestar desde Por repartir', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/prestamos', { ...prestamoAAna, sobreOrigenId: 'pr' });

    expect(saldoDeSobre(memoria, 'pr')).toBe(-200_000n);
  });

  it.each([
    ['desde el Pago de tarjeta', { sobreOrigenId: 'pago-tarjeta' }, 'SOBRE_NO_PUEDE_DAR_DINERO'],
    ['a una cuenta que no es de persona', { sobreOrigenId: 'comida', cuentaPersonaId: 'efectivo' }, 'CUENTA_NO_ES_PERSONA'],
    ['desde una cuenta que no puede pagar', { sobreOrigenId: 'comida', cuentaOrigenId: 'sueldo' }, 'CUENTA_NO_PUEDE_PAGAR'],
    ['con débito sin decir de qué sobre sale', {}, 'PRESTAMO_SIN_SOBRE'],
  ])('rechaza prestar %s sin guardar nada', async (_caso, cambio, codigo) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/prestamos', { ...prestamoAAna, ...cambio });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.guardadas).toHaveLength(0);
  });
});

describe('POST /cobros', () => {
  it('cuando Ana me paga, el dinero entra al débito y a Por repartir, y su cuenta vuelve a cero', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/prestamos', { ...prestamoAAna, sobreOrigenId: 'comida' });
    await enviar(app, '/cobros', conAna);

    expect(saldoDeCuenta(memoria, 'ana')).toBe(0n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(200_000n);
  });
});

describe('POST /deudas', () => {
  it('pedirle prestado a Ana entra a Por repartir y su cuenta queda en negativo porque le debo', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/deudas', conAna);

    expect(saldoDeCuenta(memoria, 'ana')).toBe(-200_000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(200_000n);
  });
});

describe('POST /pagos-de-deuda', () => {
  it('pagarle a Ana sale del sobre elegido y salda la deuda', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/deudas', conAna);
    await enviar(app, '/pagos-de-deuda', { ...conAna, sobreOrigenId: 'pr' });

    expect(saldoDeCuenta(memoria, 'ana')).toBe(0n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(0n);
  });

  it('pedir sin sobre de origen responde 400 y dice qué campo', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/pagos-de-deuda', conAna);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ campos: ['sobreOrigenId'] });
  });
});

describe('operaciones con personas', () => {
  it('prestar, cobrar, pedir prestado y pagar mantienen el presupuesto cuadrado', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/ingresos', {
      fuenteId: 'sueldo',
      cuentaDestinoId: 'debito',
      montoCentavos: '1000000',
      fecha: '2025-06-15',
      descripcion: 'Quincena',
    });
    await enviar(app, '/prestamos', { ...prestamoAAna, sobreOrigenId: 'pr' });
    await enviar(app, '/cobros', { ...conAna, montoCentavos: '50000' });
    await enviar(app, '/deudas', { ...conAna, montoCentavos: '30000' });
    await enviar(app, '/pagos-de-deuda', { ...conAna, montoCentavos: '30000', sobreOrigenId: 'pr' });

    expect(memoria.guardadas).toHaveLength(5);
    expect(descuadreTotal(memoria)).toBe(0n);
  });
});
