import { describe, expect, it } from 'vitest';
import { construirAjuste, type DatosDelAjuste } from './ajustes.js';
import { centavos } from './dinero.js';
import { CuentaNoSeAjusta, SinDiferencia } from './errores.js';

function datos(tipo: string, saldo: bigint, saldoReal: bigint): DatosDelAjuste {
  return {
    cuenta: { id: 'cuenta', tipo, saldo: centavos(saldo) },
    saldoReal: centavos(saldoReal),
    sobreDelFaltanteId: 'sobre',
    porRepartirId: 'pr',
    pagoDeTarjetaId: tipo === 'tarjeta' ? 'pago' : null,
    categoriaDeAjusteId: 'cat-ajuste',
    fuenteDeAjusteId: 'fuente-ajuste',
  };
}

function sumaCero(montos: readonly bigint[]): boolean {
  return montos.reduce((suma, monto) => suma + monto, 0n) === 0n;
}

describe('construirAjuste', () => {
  it('en efectivo con faltante: la cuenta baja, la categoría Ajuste sube y el sobre elegido paga', () => {
    expect(construirAjuste(datos('efectivo', 1000n, 700n))).toEqual({
      movimientos: [
        { cuentaId: 'cuenta', monto: -300n },
        { cuentaId: 'cat-ajuste', monto: 300n },
      ],
      movimientosPresupuesto: [{ sobreId: 'sobre', monto: -300n, clase: 'gasto' }],
    });
  });

  it('en efectivo con sobrante: entra desde la fuente Ajuste y va a Por repartir', () => {
    expect(construirAjuste(datos('efectivo', 1000n, 1250n))).toEqual({
      movimientos: [
        { cuentaId: 'fuente-ajuste', monto: -250n },
        { cuentaId: 'cuenta', monto: 250n },
      ],
      movimientosPresupuesto: [{ sobreId: 'pr', monto: 250n, clase: 'ingreso' }],
    });
  });

  it('en tarjeta con más deuda: el sobre elegido baja y el Pago de tarjeta sube lo mismo', () => {
    expect(construirAjuste(datos('tarjeta', -1000n, -1400n)).movimientosPresupuesto).toEqual([
      { sobreId: 'sobre', monto: -400n, clase: 'gasto' },
      { sobreId: 'pago', monto: 400n, clase: 'tarjeta' },
    ]);
  });

  it('en tarjeta con menos deuda: el Pago de tarjeta baja y eso regresa a Por repartir', () => {
    expect(construirAjuste(datos('tarjeta', -1000n, -600n)).movimientosPresupuesto).toEqual([
      { sobreId: 'pago', monto: -400n, clase: 'tarjeta' },
      { sobreId: 'pr', monto: 400n, clase: 'ingreso' },
    ]);
  });

  it.each([
    ['efectivo', 1000n, 10n],
    ['efectivo', 1000n, 5000n],
    ['tarjeta', -1000n, -10n],
    ['tarjeta', -1000n, -5000n],
  ])('en %s de %s a %s el dinero suma cero', (tipo, saldo, saldoReal) => {
    expect(sumaCero(construirAjuste(datos(tipo, saldo, saldoReal)).movimientos.map((movimiento) => movimiento.monto))).toBe(
      true,
    );
  });

  it('sin diferencia no hay nada que ajustar', () => {
    expect(() => construirAjuste(datos('efectivo', 500n, 500n))).toThrow(SinDiferencia);
  });

  it.each(['persona', 'ingreso', 'gasto'])('no ajusta una cuenta de tipo %s', (tipo) => {
    expect(() => construirAjuste(datos(tipo, 0n, 100n))).toThrow(CuentaNoSeAjusta);
  });
});
