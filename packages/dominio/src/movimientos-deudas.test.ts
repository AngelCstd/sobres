import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { centavos } from './dinero.js';
import { CuentaRepetida, MismaCuenta, MontoNoPositivo, ReversaVacia, SaldoInicialVacio } from './errores.js';
import {
  construirCobroDePrestamo,
  construirDeuda,
  construirGasto,
  construirPagoDeDeuda,
  construirPrestamo,
  construirReversa,
  construirSaldoInicial,
  type MovimientoBorrador,
} from './movimientos.js';

const sumar = (movimientos: readonly MovimientoBorrador[]): bigint =>
  movimientos.reduce<bigint>((total, movimiento) => total + movimiento.monto, 0n);

const montoPositivo = fc.bigInt({ min: 1n, max: 10n ** 18n });

describe('préstamos con una persona (una sola cuenta por persona)', () => {
  it('prestar resta de mi cuenta y deja a la persona en positivo (me debe)', () => {
    expect(construirPrestamo({ cuentaOrigenId: 'debito', cuentaPersonaId: 'ana', monto: centavos(50_000n) })).toEqual([
      { cuentaId: 'debito', monto: -50_000n },
      { cuentaId: 'ana', monto: 50_000n },
    ]);
  });

  it('cuando me paga, su saldo baja hacia cero y suma a mi cuenta', () => {
    expect(
      construirCobroDePrestamo({ cuentaPersonaId: 'ana', cuentaDestinoId: 'debito', monto: centavos(20_000n) }),
    ).toEqual([
      { cuentaId: 'ana', monto: -20_000n },
      { cuentaId: 'debito', monto: 20_000n },
    ]);
  });

  it('pedir prestado deja a la persona en negativo (le debo) y suma a mi cuenta', () => {
    expect(construirDeuda({ cuentaPersonaId: 'beto', cuentaDestinoId: 'debito', monto: centavos(30_000n) })).toEqual([
      { cuentaId: 'beto', monto: -30_000n },
      { cuentaId: 'debito', monto: 30_000n },
    ]);
  });

  it('pagarle resta de mi cuenta y acerca su saldo a cero', () => {
    expect(
      construirPagoDeDeuda({ cuentaOrigenId: 'debito', cuentaPersonaId: 'beto', monto: centavos(10_000n) }),
    ).toEqual([
      { cuentaId: 'debito', monto: -10_000n },
      { cuentaId: 'beto', monto: 10_000n },
    ]);
  });
});

describe('saldo neto con una misma persona', () => {
  it('si le presto 500 y luego ella me presta 800, su cuenta queda en -300: le debo 300', () => {
    const movimientos = [
      ...construirPrestamo({ cuentaOrigenId: 'debito', cuentaPersonaId: 'ana', monto: centavos(50_000n) }),
      ...construirDeuda({ cuentaPersonaId: 'ana', cuentaDestinoId: 'debito', monto: centavos(80_000n) }),
    ];
    expect(sumar(movimientos.filter((movimiento) => movimiento.cuentaId === 'ana'))).toBe(-30_000n);
  });
});

describe('reglas comunes a préstamos y deudas', () => {
  const constructores = [
    ['prestar', (monto: bigint, a = 'a', b = 'b') => construirPrestamo({ cuentaOrigenId: a, cuentaPersonaId: b, monto: centavos(monto) })],
    ['cobrar', (monto: bigint, a = 'a', b = 'b') => construirCobroDePrestamo({ cuentaPersonaId: a, cuentaDestinoId: b, monto: centavos(monto) })],
    ['pedir prestado', (monto: bigint, a = 'a', b = 'b') => construirDeuda({ cuentaPersonaId: a, cuentaDestinoId: b, monto: centavos(monto) })],
    ['pagar deuda', (monto: bigint, a = 'a', b = 'b') => construirPagoDeDeuda({ cuentaOrigenId: a, cuentaPersonaId: b, monto: centavos(monto) })],
  ] as const;

  it.each(constructores)('%s: rechaza montos de cero o negativos', (_nombre, construir) => {
    expect(() => construir(0n)).toThrow(MontoNoPositivo);
    expect(() => construir(-1n)).toThrow(MontoNoPositivo);
  });

  it.each(constructores)('%s: rechaza usar la misma cuenta en los dos lados', (_nombre, construir) => {
    expect(() => construir(100n, 'x', 'x')).toThrow(MismaCuenta);
  });

  it.each(constructores)('%s: con cualquier monto positivo los movimientos suman cero', (_nombre, construir) => {
    fc.assert(fc.property(montoPositivo, (monto) => sumar(construir(monto)) === 0n));
  });
});

describe('construirSaldoInicial', () => {
  it('la diferencia entre lo que tengo y lo que debo va a la cuenta de capital', () => {
    expect(
      construirSaldoInicial({
        cuentaCapitalId: 'capital',
        saldos: [
          { cuentaId: 'debito', monto: centavos(1_000_000n) },
          { cuentaId: 'tarjeta', monto: centavos(-250_000n) },
        ],
      }),
    ).toEqual([
      { cuentaId: 'debito', monto: 1_000_000n },
      { cuentaId: 'tarjeta', monto: -250_000n },
      { cuentaId: 'capital', monto: -750_000n },
    ]);
  });

  it('ignora las cuentas que empiezan en cero', () => {
    const movimientos = construirSaldoInicial({
      cuentaCapitalId: 'capital',
      saldos: [
        { cuentaId: 'debito', monto: centavos(500n) },
        { cuentaId: 'efectivo', monto: centavos(0n) },
      ],
    });
    expect(movimientos.map((movimiento) => movimiento.cuentaId)).toEqual(['debito', 'capital']);
  });

  it('no agrega capital cuando los saldos ya se compensan entre sí', () => {
    const movimientos = construirSaldoInicial({
      cuentaCapitalId: 'capital',
      saldos: [
        { cuentaId: 'debito', monto: centavos(500n) },
        { cuentaId: 'tarjeta', monto: centavos(-500n) },
      ],
    });
    expect(movimientos).toHaveLength(2);
  });

  it('rechaza un saldo inicial donde todas las cuentas están en cero', () => {
    expect(() =>
      construirSaldoInicial({ cuentaCapitalId: 'capital', saldos: [{ cuentaId: 'debito', monto: centavos(0n) }] }),
    ).toThrow(SaldoInicialVacio);
  });

  it('rechaza la misma cuenta dos veces', () => {
    expect(() =>
      construirSaldoInicial({
        cuentaCapitalId: 'capital',
        saldos: [
          { cuentaId: 'debito', monto: centavos(1n) },
          { cuentaId: 'debito', monto: centavos(2n) },
        ],
      }),
    ).toThrow(CuentaRepetida);
  });

  it('con cualquier combinación de saldos, los movimientos suman cero', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.record({ cuentaId: fc.string({ minLength: 1 }), monto: fc.bigInt({ min: -(10n ** 15n), max: 10n ** 15n }) }), {
          selector: (saldo) => saldo.cuentaId,
          minLength: 1,
        }),
        (saldos) => {
          fc.pre(saldos.some((saldo) => saldo.monto !== 0n) && saldos.every((saldo) => saldo.cuentaId !== 'capital'));
          const movimientos = construirSaldoInicial({
            cuentaCapitalId: 'capital',
            saldos: saldos.map((saldo) => ({ cuentaId: saldo.cuentaId, monto: centavos(saldo.monto) })),
          });
          return sumar(movimientos) === 0n;
        },
      ),
    );
  });
});

describe('construirReversa', () => {
  it('invierte el signo de cada movimiento original, en el mismo orden', () => {
    const gasto = construirGasto({ cuentaOrigenId: 'debito', cuentaGastosId: 'gastos', monto: centavos(25_000n) });
    expect(construirReversa(gasto)).toEqual([
      { cuentaId: 'debito', monto: 25_000n },
      { cuentaId: 'gastos', monto: -25_000n },
    ]);
  });

  it('el original más su reversa dejan cada cuenta en cero', () => {
    fc.assert(
      fc.property(montoPositivo, (monto) => {
        const original = construirGasto({ cuentaOrigenId: 'debito', cuentaGastosId: 'gastos', monto: centavos(monto) });
        const juntos = [...original, ...construirReversa(original)];
        return ['debito', 'gastos'].every(
          (cuenta) => sumar(juntos.filter((movimiento) => movimiento.cuentaId === cuenta)) === 0n,
        );
      }),
    );
  });

  it('rechaza revertir una lista vacía', () => {
    expect(() => construirReversa([])).toThrow(ReversaVacia);
  });
});
