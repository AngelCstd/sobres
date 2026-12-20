import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import { MismoSobre, MontoNoPositivo } from './errores.js';
import {
  asignarASobre,
  moverEntreSobres,
  presupuestoDeCobro,
  presupuestoDeDeuda,
  presupuestoDeGasto,
  presupuestoDeIngreso,
  presupuestoDePagoDeDeuda,
  presupuestoDeDisposicionDeEfectivo,
  presupuestoDePagoDeTarjeta,
  presupuestoDeTraspasoEntreTarjetas,
  presupuestoDePrestamo,
  presupuestoDeSaldoInicial,
  revertirPresupuesto,
} from './presupuesto.js';

const monto = centavos(10_000n);

describe('movimientos de presupuesto', () => {
  it('el saldo inicial de efectivo entra completo a Por repartir', () => {
    expect(presupuestoDeSaldoInicial({ porRepartirId: 'pr', efectivoInicial: monto })).toEqual([
      { sobreId: 'pr', monto: 10_000n, clase: 'saldo_inicial' },
    ]);
  });

  it('un saldo inicial de cero no genera movimientos', () => {
    expect(presupuestoDeSaldoInicial({ porRepartirId: 'pr', efectivoInicial: centavos(0n) })).toEqual([]);
  });

  it('un ingreso entra a Por repartir', () => {
    expect(presupuestoDeIngreso({ porRepartirId: 'pr', monto })).toEqual([{ sobreId: 'pr', monto: 10_000n, clase: 'ingreso' }]);
  });

  it('asignar saca de Por repartir y mete al sobre', () => {
    expect(asignarASobre({ porRepartirId: 'pr', sobreId: 'comida', monto })).toEqual([
      { sobreId: 'pr', monto: -10_000n, clase: 'asignacion' },
      { sobreId: 'comida', monto: 10_000n, clase: 'asignacion' },
    ]);
  });

  it('mover entre sobres saca de uno y mete al otro', () => {
    expect(moverEntreSobres({ sobreOrigenId: 'ocio', sobreDestinoId: 'salud', monto })).toEqual([
      { sobreId: 'ocio', monto: -10_000n, clase: 'mover' },
      { sobreId: 'salud', monto: 10_000n, clase: 'mover' },
    ]);
  });

  it('rechaza mover dinero al mismo sobre', () => {
    expect(() => moverEntreSobres({ sobreOrigenId: 'ocio', sobreDestinoId: 'ocio', monto })).toThrow(MismoSobre);
  });

  it('un gasto con débito solo resta del sobre', () => {
    expect(presupuestoDeGasto({ sobreId: 'comida', monto, pagoDeTarjetaId: null })).toEqual([
      { sobreId: 'comida', monto: -10_000n, clase: 'gasto' },
    ]);
  });

  it('un gasto con tarjeta resta del sobre y aparta lo mismo en el Pago de esa tarjeta', () => {
    expect(presupuestoDeGasto({ sobreId: 'comida', monto, pagoDeTarjetaId: 'pago-oro' })).toEqual([
      { sobreId: 'comida', monto: -10_000n, clase: 'gasto' },
      { sobreId: 'pago-oro', monto: 10_000n, clase: 'tarjeta' },
    ]);
  });

  it('pagar la tarjeta resta del sobre Pago de tarjeta cuando alcanza lo apartado', () => {
    expect(
      presupuestoDePagoDeTarjeta({ pagoDeTarjetaId: 'pago-oro', monto, disponibleEnElPago: centavos(15_000n), sobreDelFaltanteId: 'pr' }),
    ).toEqual([{ sobreId: 'pago-oro', monto: -10_000n, clase: 'pago_tarjeta' }]);
  });

  it('pagar la tarjeta por más de lo apartado saca el faltante del sobre que elijo', () => {
    expect(
      presupuestoDePagoDeTarjeta({ pagoDeTarjetaId: 'pago-oro', monto, disponibleEnElPago: centavos(3_000n), sobreDelFaltanteId: 'comida' }),
    ).toEqual([
      { sobreId: 'pago-oro', monto: -3_000n, clase: 'pago_tarjeta' },
      { sobreId: 'comida', monto: -7_000n, clase: 'pago_tarjeta' },
    ]);
  });

  it('si el Pago de tarjeta está en cero o en negativo, todo el pago sale del sobre que elijo', () => {
    expect(
      presupuestoDePagoDeTarjeta({ pagoDeTarjetaId: 'pago-oro', monto, disponibleEnElPago: centavos(-500n), sobreDelFaltanteId: 'pr' }),
    ).toEqual([{ sobreId: 'pr', monto: -10_000n, clase: 'pago_tarjeta' }]);
  });

  it('el faltante de un pago de tarjeta no puede salir del mismo Pago de tarjeta', () => {
    expect(() =>
      presupuestoDePagoDeTarjeta({ pagoDeTarjetaId: 'pago-oro', monto, disponibleEnElPago: centavos(0n), sobreDelFaltanteId: 'pago-oro' }),
    ).toThrow(MismoSobre);
  });

  it('pagar una tarjeta con otra pasa lo apartado del Pago de la pagada al Pago de la que paga', () => {
    expect(
      presupuestoDeTraspasoEntreTarjetas({
        pagoDeLaQuePagaId: 'pago-nu',
        pagoDeLaPagadaId: 'pago-oro',
        monto,
        disponibleEnElPagoDeLaPagada: centavos(20_000n),
      }),
    ).toEqual([
      { sobreId: 'pago-oro', monto: -10_000n, clase: 'pago_tarjeta' },
      { sobreId: 'pago-nu', monto: 10_000n, clase: 'tarjeta' },
    ]);
  });

  it('pagar una tarjeta con otra solo pasa lo que estaba apartado para la pagada', () => {
    expect(
      presupuestoDeTraspasoEntreTarjetas({
        pagoDeLaQuePagaId: 'pago-nu',
        pagoDeLaPagadaId: 'pago-oro',
        monto,
        disponibleEnElPagoDeLaPagada: centavos(4_000n),
      }),
    ).toEqual([
      { sobreId: 'pago-oro', monto: -4_000n, clase: 'pago_tarjeta' },
      { sobreId: 'pago-nu', monto: 4_000n, clase: 'tarjeta' },
    ]);
  });

  it('pagar una tarjeta con otra sin nada apartado no mueve sobres', () => {
    expect(
      presupuestoDeTraspasoEntreTarjetas({
        pagoDeLaQuePagaId: 'pago-nu',
        pagoDeLaPagadaId: 'pago-oro',
        monto,
        disponibleEnElPagoDeLaPagada: centavos(0n),
      }),
    ).toEqual([]);
  });

  it('una tarjeta no se paga a sí misma', () => {
    expect(() =>
      presupuestoDeTraspasoEntreTarjetas({
        pagoDeLaQuePagaId: 'pago-oro',
        pagoDeLaPagadaId: 'pago-oro',
        monto,
        disponibleEnElPagoDeLaPagada: centavos(0n),
      }),
    ).toThrow(MismoSobre);
  });

  it('sacar efectivo con la tarjeta entra a Por repartir como deuda', () => {
    expect(presupuestoDeDisposicionDeEfectivo({ porRepartirId: 'pr', monto })).toEqual([
      { sobreId: 'pr', monto: 10_000n, clase: 'deuda' },
    ]);
  });

  it('prestar resta del sobre que yo elija, sea Por repartir u otro', () => {
    expect(presupuestoDePrestamo({ sobreOrigenId: 'ahorro', monto })).toEqual([
      { sobreId: 'ahorro', monto: -10_000n, clase: 'prestamo' },
    ]);
  });

  it('cobrar un préstamo entra a Por repartir', () => {
    expect(presupuestoDeCobro({ porRepartirId: 'pr', monto })).toEqual([{ sobreId: 'pr', monto: 10_000n, clase: 'cobro' }]);
  });

  it('pedir prestado entra a Por repartir', () => {
    expect(presupuestoDeDeuda({ porRepartirId: 'pr', monto })).toEqual([{ sobreId: 'pr', monto: 10_000n, clase: 'deuda' }]);
  });

  it('pagar una deuda resta del sobre que yo elija', () => {
    expect(presupuestoDePagoDeDeuda({ sobreOrigenId: 'pr', monto })).toEqual([
      { sobreId: 'pr', monto: -10_000n, clase: 'pago_deuda' },
    ]);
  });

  it('revertir invierte cada movimiento y conserva su clase para que cuente en el mismo rubro', () => {
    const gasto = presupuestoDeGasto({ sobreId: 'comida', monto, pagoDeTarjetaId: 'pago-oro' });
    expect(revertirPresupuesto(gasto)).toEqual([
      { sobreId: 'comida', monto: 10_000n, clase: 'gasto' },
      { sobreId: 'pago-oro', monto: -10_000n, clase: 'tarjeta' },
    ]);
  });

  it.each([
    ['ingreso', () => presupuestoDeIngreso({ porRepartirId: 'pr', monto: centavos(0n) })],
    ['asignar', () => asignarASobre({ porRepartirId: 'pr', sobreId: 's', monto: centavos(0n) })],
    ['gasto', () => presupuestoDeGasto({ sobreId: 's', monto: centavos(-1n), pagoDeTarjetaId: null })],
    [
      'pago de tarjeta',
      () => presupuestoDePagoDeTarjeta({ pagoDeTarjetaId: 'p', monto: centavos(0n), disponibleEnElPago: centavos(0n), sobreDelFaltanteId: 'pr' }),
    ],
    [
      'pagar una tarjeta con otra',
      () =>
        presupuestoDeTraspasoEntreTarjetas({
          pagoDeLaQuePagaId: 'a',
          pagoDeLaPagadaId: 'b',
          monto: centavos(0n),
          disponibleEnElPagoDeLaPagada: centavos(0n),
        }),
    ],
    ['sacar efectivo con la tarjeta', () => presupuestoDeDisposicionDeEfectivo({ porRepartirId: 'pr', monto: centavos(0n) })],
    ['préstamo', () => presupuestoDePrestamo({ sobreOrigenId: 's', monto: centavos(0n) })],
    ['pago de deuda', () => presupuestoDePagoDeDeuda({ sobreOrigenId: 's', monto: centavos(-5n) })],
  ])('%s: rechaza montos de cero o negativos', (_nombre, construir) => {
    expect(construir).toThrow(MontoNoPositivo);
  });
});
