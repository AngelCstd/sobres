import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { centavos } from './dinero.js';
import { MismaCuenta, MontoNoPositivo } from './errores.js';
import {
  construirGasto,
  construirIngreso,
  construirTransferencia,
  type MovimientoBorrador,
} from './movimientos.js';

const sumar = (movimientos: MovimientoBorrador[]): bigint =>
  movimientos.reduce((total, movimiento) => total + movimiento.monto, 0n);

describe('construirIngreso', () => {
  it('suma el monto a la cuenta destino y lo resta de la fuente de ingreso', () => {
    expect(
      construirIngreso({ fuenteIngresoId: 'sueldo', cuentaDestinoId: 'debito', monto: centavos(1_000_000n) }),
    ).toEqual([
      { cuentaId: 'sueldo', monto: -1_000_000n },
      { cuentaId: 'debito', monto: 1_000_000n },
    ]);
  });
});

describe('construirGasto', () => {
  it('resta el monto de la cuenta que paga y lo suma a la cuenta de gastos', () => {
    expect(
      construirGasto({ cuentaOrigenId: 'debito', cuentaGastosId: 'gastos', monto: centavos(25_000n) }),
    ).toEqual([
      { cuentaId: 'debito', monto: -25_000n },
      { cuentaId: 'gastos', monto: 25_000n },
    ]);
  });

  it('con tarjeta, deja la tarjeta más negativa (más deuda)', () => {
    const [tarjeta] = construirGasto({
      cuentaOrigenId: 'tarjeta',
      cuentaGastosId: 'gastos',
      monto: centavos(10_000n),
    });
    expect(tarjeta).toEqual({ cuentaId: 'tarjeta', monto: -10_000n });
  });
});

describe('construirTransferencia', () => {
  it('pagar la tarjeta resta del débito y acerca la tarjeta a cero', () => {
    expect(
      construirTransferencia({ cuentaOrigenId: 'debito', cuentaDestinoId: 'tarjeta', monto: centavos(528_000n) }),
    ).toEqual([
      { cuentaId: 'debito', monto: -528_000n },
      { cuentaId: 'tarjeta', monto: 528_000n },
    ]);
  });

  it('rechaza transferir a la misma cuenta', () => {
    expect(() =>
      construirTransferencia({ cuentaOrigenId: 'debito', cuentaDestinoId: 'debito', monto: centavos(100n) }),
    ).toThrow(MismaCuenta);
  });
});

describe('reglas comunes a los tres constructores', () => {
  const constructores = [
    ['ingreso', (monto: bigint) => construirIngreso({ fuenteIngresoId: 'a', cuentaDestinoId: 'b', monto: centavos(monto) })],
    ['gasto', (monto: bigint) => construirGasto({ cuentaOrigenId: 'a', cuentaGastosId: 'b', monto: centavos(monto) })],
    ['transferencia', (monto: bigint) => construirTransferencia({ cuentaOrigenId: 'a', cuentaDestinoId: 'b', monto: centavos(monto) })],
  ] as const;

  it.each(constructores)('%s: rechaza un monto de cero', (_nombre, construir) => {
    expect(() => construir(0n)).toThrow(MontoNoPositivo);
  });

  it.each(constructores)('%s: rechaza un monto negativo', (_nombre, construir) => {
    expect(() => construir(-500n)).toThrow(MontoNoPositivo);
  });

  it.each(constructores)('%s: con cualquier monto positivo, los movimientos suman exactamente cero', (_nombre, construir) => {
    fc.assert(
      fc.property(fc.bigInt({ min: 1n, max: 10n ** 18n }), (monto) => {
        expect(sumar(construir(monto))).toBe(0n);
      }),
    );
  });

  it.each(constructores)('%s: siempre produce exactamente dos movimientos, ninguno en cero', (_nombre, construir) => {
    fc.assert(
      fc.property(fc.bigInt({ min: 1n, max: 10n ** 18n }), (monto) => {
        const movimientos = construir(monto);
        expect(movimientos).toHaveLength(2);
        expect(movimientos.every((movimiento) => movimiento.monto !== 0n)).toBe(true);
      }),
    );
  });
});
