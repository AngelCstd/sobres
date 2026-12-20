import { describe, expect, it } from 'vitest';
import { CUENTAS_DE_EFECTIVO, descuadreTotal, enviar, montarApp, saldoDeCuenta, saldoDeSobre } from './pruebas/escenario-http.js';


const saldoValido = {
  fecha: '2025-06-15',
  saldos: [
    { cuentaId: 'debito', montoCentavos: '800000' },
    { cuentaId: 'efectivo', montoCentavos: '50000' },
    { cuentaId: 'tarjeta', montoCentavos: '-300000' },
    { cuentaId: 'ana', montoCentavos: '20000' },
  ],
};

describe('POST /saldo-inicial', () => {
  it('el efectivo y el débito iniciales entran a Por repartir; la deuda de tarjeta no toca sobres', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/inicio', {});
    const respuesta = await enviar(app, '/saldo-inicial', saldoValido);

    expect(respuesta.status).toBe(201);
    expect(saldoDeSobre(memoria, 'pr')).toBe(850_000n);
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(saldoDeCuenta(memoria, 'tarjeta')).toBe(-300_000n);
    expect(saldoDeCuenta(memoria, 'ana')).toBe(20_000n);
  });

  it('el saldo inicial deja el presupuesto cuadrado contra el efectivo y débito', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/inicio', {});
    await enviar(app, '/saldo-inicial', saldoValido);

    expect(CUENTAS_DE_EFECTIVO.size).toBe(2);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it.each([
    ['una fuente de ingreso', [{ cuentaId: 'sueldo', montoCentavos: '100' }], 422, 'CUENTA_NO_ADMITE_SALDO_INICIAL'],
    ['la misma cuenta dos veces', [{ cuentaId: 'debito', montoCentavos: '1' }, { cuentaId: 'debito', montoCentavos: '2' }], 422, 'CUENTA_REPETIDA'],
    ['todo en cero', [{ cuentaId: 'debito', montoCentavos: '0' }], 422, 'SALDO_INICIAL_VACIO'],
    ['un monto con decimales', [{ cuentaId: 'debito', montoCentavos: '10.5' }], 400, 'DATOS_INVALIDOS'],
  ])('rechaza %s sin guardar nada', async (_caso, saldos, estado, codigo) => {
    const { app, memoria } = montarApp();
    await enviar(app, '/inicio', {});
    const respuesta = await enviar(app, '/saldo-inicial', { fecha: '2025-06-15', saldos });

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.guardadas).toHaveLength(0);
  });
});
