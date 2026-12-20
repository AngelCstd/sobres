import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { fechaCorta, fechaRelativa } from './fechas';
import { montoConSigno, montoCorto } from './montos';

describe('formato', () => {
  it('montoCorto quita los centavos en cero y usa el signo menos tipográfico', () => {
    expect(montoCorto(centavos(1330000n))).toBe('$13,300');
    expect(montoCorto(centavos(12050n))).toBe('$120.50');
    expect(montoCorto(centavos(-420000n))).toBe('−$4,200');
  });

  it('montoConSigno pone + a lo que entra', () => {
    expect(montoConSigno(centavos(1500000n))).toBe('+$15,000');
    expect(montoConSigno(centavos(-120000n))).toBe('−$1,200');
  });

  it('fechaRelativa dice hoy, ayer o el día con el mes corto, también al cambiar de mes', () => {
    expect(fechaRelativa('2026-12-20', '2026-12-20')).toBe('hoy');
    expect(fechaRelativa('2026-11-30', '2026-12-01')).toBe('ayer');
    expect(fechaRelativa('2026-12-17', '2026-12-20')).toBe('17 dic');
    expect(fechaCorta('2027-01-05')).toBe('5 ene');
  });
});
