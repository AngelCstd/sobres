import { describe, expect, it } from 'vitest';
import { esquemaDeSobre } from './sobre';

describe('esquemaDeSobre', () => {
  it('si no dices cuánto le pones hoy, le pone la meta', () => {
    const lectura = esquemaDeSobre.parse({ nombre: 'Salidas', tipo: 'gasto', meta: '3,000', asignado: '' });

    expect(lectura).toEqual({ nombre: 'Salidas', tipo: 'gasto', meta: 300_000n, asignado: 300_000n });
  });

  it('respeta lo que le pones hoy aunque sea distinto de la meta', () => {
    const lectura = esquemaDeSobre.parse({ nombre: 'Veterinario', tipo: 'ahorro', meta: '1,000', asignado: '250.50' });

    expect(lectura.asignado).toBe(25_050n);
  });

  it('pide elegir si es para gastar o para ahorrar', () => {
    const lectura = esquemaDeSobre.safeParse({ nombre: 'Salidas', meta: '', asignado: '' });

    expect(lectura.error?.issues[0]?.message).toBe('Elige cómo funciona.');
  });
});
