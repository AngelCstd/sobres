import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { centavos, centavosDesdeTexto, formatearMonto, leerMonto } from './dinero.js';

describe('leerMonto', () => {
  it('convierte pesos enteros a centavos', () => {
    expect(leerMonto('1234')).toBe(123400n);
  });

  it('completa con cero un solo decimal ("12.5" son 1250 centavos)', () => {
    expect(leerMonto('12.5')).toBe(1250n);
  });

  it('acepta signo de pesos y comas de miles', () => {
    expect(leerMonto('$1,234,567.89')).toBe(123456789n);
  });

  it('lee montos negativos con o sin signo de pesos', () => {
    expect(leerMonto('-$12.30')).toBe(-1230n);
    expect(leerMonto('-12.30')).toBe(-1230n);
  });

  it('ignora espacios al inicio y al final', () => {
    expect(leerMonto('  45.00 ')).toBe(4500n);
  });

  it('no pierde precisión con montos más grandes que 2^53', () => {
    expect(leerMonto('90071992547409.93')).toBe(9007199254740993n);
  });

  it.each([
    ['vacío', ''],
    ['texto', 'abc'],
    ['tres decimales', '1.234'],
    ['comas mal agrupadas', '1,2,3'],
    ['punto sin decimales', '12.'],
    ['dos signos', '--5'],
  ])('rechaza un monto inválido (%s) devolviendo null', (_caso, texto) => {
    expect(leerMonto(texto)).toBeNull();
  });
});

describe('formatearMonto', () => {
  it('muestra centavos como pesos con separador de miles', () => {
    expect(formatearMonto(centavos(123456n))).toBe('$1,234.56');
  });

  it('muestra cero como $0.00', () => {
    expect(formatearMonto(centavos(0n))).toBe('$0.00');
  });

  it('muestra negativos con el signo antes del símbolo', () => {
    expect(formatearMonto(centavos(-5n))).toBe('-$0.05');
  });

  it('no pierde precisión con montos más grandes que 2^53', () => {
    expect(formatearMonto(centavos(9007199254740993n))).toBe('$90,071,992,547,409.93');
  });
});

describe('leerMonto y formatearMonto juntos', () => {
  it('formatear un monto y volverlo a leer da exactamente el mismo monto', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 18n), max: 10n ** 18n }), (valor) => {
        const monto = centavos(valor);
        expect(leerMonto(formatearMonto(monto))).toBe(monto);
      }),
    );
  });
});

describe('centavosDesdeTexto', () => {
  it('convierte el texto de centavos que manda el API a bigint exacto', () => {
    expect(centavosDesdeTexto('9007199254740993')).toBe(9007199254740993n);
    expect(centavosDesdeTexto('-250')).toBe(-250n);
  });

  it.each(['12.50', '1e3', '', ' 5', 'abc'])('rechaza "%s" porque no son centavos enteros', (texto) => {
    expect(centavosDesdeTexto(texto)).toBeNull();
  });
});
