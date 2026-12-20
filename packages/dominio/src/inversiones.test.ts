import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import { cambioDeInversion, construirGananciaDeInversion, construirPerdidaDeInversion } from './inversiones.js';

const gbm = { id: 'gbm', esInversion: true, saldo: centavos(5_000_000n) };

describe('cambioDeInversion', () => {
  it('si el saldo real es mayor, es una ganancia por la diferencia', () => {
    expect(cambioDeInversion(gbm, centavos(5_120_000n))).toEqual({ tipo: 'ganancia', monto: 120_000n });
  });

  it('si el saldo real es menor, es una pérdida por la diferencia en positivo', () => {
    expect(cambioDeInversion(gbm, centavos(4_900_000n))).toEqual({ tipo: 'perdida', monto: 100_000n });
  });

  it('sin diferencia no hay nada que registrar', () => {
    expect(() => cambioDeInversion(gbm, centavos(5_000_000n))).toThrow(expect.objectContaining({ codigo: 'SIN_DIFERENCIA' }));
  });

  it('una cuenta que no es de inversión se rechaza', () => {
    expect(() => cambioDeInversion({ ...gbm, esInversion: false }, centavos(1n))).toThrow(
      expect.objectContaining({ codigo: 'CUENTA_NO_ES_DE_INVERSION' }),
    );
  });
});

describe('ganancia y pérdida de inversión', () => {
  it('la ganancia sale de la fuente de rendimientos, entra a la cuenta y suma directo al sobre elegido', () => {
    expect(construirGananciaDeInversion({ cuentaId: 'gbm', fuenteId: 'rendimientos', sobreId: 'ahorro', monto: centavos(500n) })).toEqual({
      movimientos: [
        { cuentaId: 'rendimientos', monto: -500n },
        { cuentaId: 'gbm', monto: 500n },
      ],
      movimientosPresupuesto: [{ sobreId: 'ahorro', monto: 500n, clase: 'ingreso' }],
    });
  });

  it('la pérdida sale de la cuenta hacia la categoría de pérdida y se resta del sobre elegido', () => {
    expect(construirPerdidaDeInversion({ cuentaId: 'gbm', categoriaId: 'perdida', sobreId: 'ahorro', monto: centavos(300n) })).toEqual({
      movimientos: [
        { cuentaId: 'gbm', monto: -300n },
        { cuentaId: 'perdida', monto: 300n },
      ],
      movimientosPresupuesto: [{ sobreId: 'ahorro', monto: -300n, clase: 'gasto' }],
    });
  });
});
