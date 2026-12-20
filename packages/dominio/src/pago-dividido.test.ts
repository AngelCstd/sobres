import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import { MismaCuenta, MontoNoPositivo, PagoSinPartes, PartesNoSumanElTotal, PrestamoSinSobre } from './errores.js';
import { descuadreDelPresupuesto } from './invariante.js';
import { construirPagoDividido, type MovimientoBorrador } from './movimientos.js';
import { presupuestoDePagoDividido, type SalidaDeUnPago } from './presupuesto.js';

const cenaConIan = [
  { cuentaId: 'restaurantes', monto: centavos(250_000n) },
  { cuentaId: 'ian', monto: centavos(250_000n) },
];

const salidasDeLaCena: SalidaDeUnPago[] = [
  { sobreId: 'comida', monto: centavos(250_000n), clase: 'gasto' },
  { sobreId: 'gastos-libres', monto: centavos(250_000n), clase: 'prestamo' },
];

describe('construirPagoDividido', () => {
  it('resta el total de la cuenta que paga y suma cada parte a su cuenta con su número de parte', () => {
    expect(construirPagoDividido({ cuentaOrigenId: 'debito', total: centavos(500_000n), destinos: cenaConIan })).toEqual([
      { cuentaId: 'debito', monto: -500_000n },
      { cuentaId: 'restaurantes', monto: 250_000n, parte: 0 },
      { cuentaId: 'ian', monto: 250_000n, parte: 1 },
    ]);
  });

  it('acepta dos partes a la misma cuenta y las deja como renglones separados', () => {
    const movimientos = construirPagoDividido({
      cuentaOrigenId: 'tarjeta',
      total: centavos(3_000n),
      destinos: [
        { cuentaId: 'gastos', monto: centavos(1_000n) },
        { cuentaId: 'gastos', monto: centavos(2_000n) },
      ],
    });

    expect(movimientos).toHaveLength(3);
  });

  it('cada parte conserva su nota y la cuenta que paga no lleva ninguna', () => {
    const movimientos = construirPagoDividido({
      cuentaOrigenId: 'debito',
      total: centavos(120_000n),
      destinos: [
        { cuentaId: 'comida', monto: centavos(65_000n), notas: 'Tacos del súper' },
        { cuentaId: 'despensa', monto: centavos(55_000n) },
      ],
    });

    expect(movimientos).toEqual([
      { cuentaId: 'debito', monto: -120_000n },
      { cuentaId: 'comida', monto: 65_000n, notas: 'Tacos del súper', parte: 0 },
      { cuentaId: 'despensa', monto: 55_000n, parte: 1 },
    ]);
  });

  it('rechaza partes que no suman el total', () => {
    expect(() => construirPagoDividido({ cuentaOrigenId: 'debito', total: centavos(400_000n), destinos: cenaConIan })).toThrow(
      PartesNoSumanElTotal,
    );
  });

  it('rechaza un pago sin partes', () => {
    expect(() => construirPagoDividido({ cuentaOrigenId: 'debito', total: centavos(100n), destinos: [] })).toThrow(PagoSinPartes);
  });

  it('rechaza una parte en cero o negativa', () => {
    expect(() =>
      construirPagoDividido({
        cuentaOrigenId: 'debito',
        total: centavos(100n),
        destinos: [
          { cuentaId: 'gastos', monto: centavos(150n) },
          { cuentaId: 'ian', monto: centavos(-50n) },
        ],
      }),
    ).toThrow(MontoNoPositivo);
  });

  it('rechaza una parte que va a la misma cuenta que paga', () => {
    expect(() =>
      construirPagoDividido({
        cuentaOrigenId: 'debito',
        total: centavos(100n),
        destinos: [{ cuentaId: 'debito', monto: centavos(100n) }],
      }),
    ).toThrow(MismaCuenta);
  });

  it('cualquier pago dividido válido suma cero', () => {
    fc.assert(
      fc.property(fc.array(fc.bigInt({ min: 1n, max: 10n ** 15n }), { minLength: 1, maxLength: 20 }), (montos) => {
        const destinos = montos.map((monto, indice) => ({ cuentaId: `destino-${String(indice)}`, monto: centavos(monto) }));
        const total = centavos(montos.reduce((suma, monto) => suma + monto, 0n));
        const movimientos = construirPagoDividido({ cuentaOrigenId: 'debito', total, destinos });
        expect(movimientos.reduce<bigint>((suma, movimiento) => suma + movimiento.monto, 0n)).toBe(0n);
      }),
    );
  });
});

describe('presupuestoDePagoDividido', () => {
  it('con débito, cada parte sale de su sobre con su clase y su número de parte, y no toca Pago de tarjeta', () => {
    expect(presupuestoDePagoDividido({ salidas: salidasDeLaCena, pagoDeTarjetaId: null })).toEqual([
      { sobreId: 'comida', monto: -250_000n, clase: 'gasto', parte: 0 },
      { sobreId: 'gastos-libres', monto: -250_000n, clase: 'prestamo', parte: 1 },
    ]);
  });

  it('con tarjeta, el préstamo no sale de ningún sobre y a Pago de tarjeta solo entra lo gastado', () => {
    expect(presupuestoDePagoDividido({ salidas: salidasDeLaCena, pagoDeTarjetaId: 'pago-tarjeta' })).toEqual([
      { sobreId: 'comida', monto: -250_000n, clase: 'gasto', parte: 0 },
      { sobreId: 'pago-tarjeta', monto: 250_000n, clase: 'tarjeta' },
    ]);
  });

  it('con tarjeta, un préstamo sin sobre no mueve nada del presupuesto', () => {
    const soloPrestamo: SalidaDeUnPago[] = [{ sobreId: null, monto: centavos(30_000n), clase: 'prestamo' }];

    expect(presupuestoDePagoDividido({ salidas: soloPrestamo, pagoDeTarjetaId: 'pago-tarjeta' })).toEqual([]);
  });

  it('con débito, rechaza un préstamo sin sobre de donde salga el dinero', () => {
    const sinSobre: SalidaDeUnPago[] = [{ sobreId: null, monto: centavos(30_000n), clase: 'prestamo' }];

    expect(() => presupuestoDePagoDividido({ salidas: sinSobre, pagoDeTarjetaId: null })).toThrow(PrestamoSinSobre);
  });

  it('rechaza un pago sin salidas de sobre', () => {
    expect(() => presupuestoDePagoDividido({ salidas: [], pagoDeTarjetaId: null })).toThrow(PagoSinPartes);
  });

  it.each([
    ['débito', 'debito', null],
    ['tarjeta', 'tarjeta', 'pago-tarjeta'],
  ])('un pago dividido con %s deja el presupuesto cuadrado contra el efectivo', (_caso, cuentaOrigenId, pagoDeTarjetaId) => {
    const movimientosDeDinero: MovimientoBorrador[] = construirPagoDividido({
      cuentaOrigenId,
      total: centavos(500_000n),
      destinos: cenaConIan,
    });
    const movimientosDePresupuesto = presupuestoDePagoDividido({ salidas: salidasDeLaCena, pagoDeTarjetaId });

    expect(
      descuadreDelPresupuesto({ movimientosDeDinero, cuentasDeEfectivo: new Set(['debito']), movimientosDePresupuesto }),
    ).toBe(0n);
  });
});
