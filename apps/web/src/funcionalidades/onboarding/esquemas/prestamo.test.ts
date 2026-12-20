import { describe, expect, it } from 'vitest';
import { esquemaDePrestamo } from './prestamo';

const valido = { personaId: 'p1', cuentaId: 'c1', sobreId: 's1', monto: '2,500', fecha: '2026-12-14', descripcion: 'Cena', nota: '' };

describe('esquemaDePrestamo', () => {
  it('lee a quién, de dónde, cuánto, cuándo y para qué', () => {
    expect(esquemaDePrestamo.parse(valido)).toEqual({ ...valido, monto: 250_000n });
  });

  it('pide a quién le prestas', () => {
    expect(esquemaDePrestamo.safeParse({ ...valido, personaId: '' }).error?.issues[0]?.message).toBe('Elige a quién le prestas.');
  });

  it('un préstamo de cero pide cuánto fue', () => {
    expect(esquemaDePrestamo.safeParse({ ...valido, monto: '' }).error?.issues[0]?.message).toBe('Escribe cuánto fue.');
  });
});
