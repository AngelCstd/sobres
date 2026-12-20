import { describe, expect, it } from 'vitest';
import { descuadreTotal, enviar, montarApp, saldoDeSobre } from './pruebas/escenario-http.js';

const ingresoValido = {
  fuenteId: 'sueldo',
  cuentaDestinoId: 'debito',
  montoCentavos: '1500000',
  fecha: '2025-06-15',
  descripcion: 'Quincena',
};

describe('POST /ingresos', () => {
  it('el sueldo entra al débito y completo a Por repartir', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/ingresos', ingresoValido);

    expect(respuesta.status).toBe(201);
    expect(memoria.guardadas[0]).toMatchObject({
      clase: 'ingreso',
      periodoId: 'junio',
      movimientos: [
        { cuentaId: 'sueldo', monto: -1_500_000n },
        { cuentaId: 'debito', monto: 1_500_000n },
      ],
    });
    expect(saldoDeSobre(memoria, 'pr')).toBe(1_500_000n);
  });

  it('el ingreso deja el presupuesto cuadrado contra el efectivo y débito', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/ingresos', ingresoValido);

    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('con la misma clave de idempotencia no se registra dos veces', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/ingresos', ingresoValido, 'quincena-1');
    await enviar(app, '/ingresos', ingresoValido, 'quincena-1');

    expect(memoria.guardadas).toHaveLength(1);
  });

  it.each([
    ['una fuente que no es de ingreso', { fuenteId: 'debito', cuentaDestinoId: 'efectivo' }, 422, 'CUENTA_NO_ES_DE_INGRESO'],
    ['recibir en una tarjeta', { cuentaDestinoId: 'tarjeta' }, 422, 'CUENTA_NO_ES_EFECTIVO'],
    ['una cuenta de otro usuario', { cuentaDestinoId: 'debito-ajeno' }, 404, 'CUENTA_NO_ENCONTRADA'],
    ['una fecha posterior al periodo abierto, que ya venció', { fecha: '2025-08-20' }, 409, 'PERIODO_VENCIDO'],
    ['un monto en cero', { montoCentavos: '0' }, 422, 'MONTO_NO_POSITIVO'],
  ])('rechaza %s sin guardar nada', async (_caso, cambio, estado, codigo) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/ingresos', { ...ingresoValido, ...cambio });

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.guardadas).toHaveLength(0);
    expect(memoria.presupuesto).toHaveLength(0);
  });

  it('rechaza un ingreso sin descripción con 400 y dice qué campo', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/ingresos', { ...ingresoValido, descripcion: '' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ campos: ['descripcion'] });
  });
});
