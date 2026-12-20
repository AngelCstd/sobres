import { describe, expect, it } from 'vitest';
import { esquemaDeParte } from './parte';

describe('esquemaDeParte', () => {
  it('una parte tuya sin monto queda vacía para llevarse lo que falta', () => {
    expect(esquemaDeParte.parse({ tipo: 'gasto', monto: '', sobreId: 's1', categoriaId: '', nota: '' })).toEqual({
      tipo: 'gasto',
      monto: null,
      sobreId: 's1',
      categoriaId: null,
      nota: '',
    });
  });

  it('una parte que te deben exige a la persona', () => {
    const lectura = esquemaDeParte.safeParse({ tipo: 'prestamo', monto: '450', sobreId: 's1', personaId: '', nota: '' });

    expect(lectura.error?.issues[0]?.message).toBe('Elige quién te debe.');
  });

  it('pide el sobre de donde sale', () => {
    const lectura = esquemaDeParte.safeParse({ tipo: 'gasto', monto: '100', sobreId: '', nota: '' });

    expect(lectura.error?.issues[0]?.message).toBe('Elige de qué sobre sale.');
  });
});
