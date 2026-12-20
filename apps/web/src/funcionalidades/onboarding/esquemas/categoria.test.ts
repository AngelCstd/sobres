import { describe, expect, it } from 'vitest';
import { esquemaDeCategoria } from './categoria';

describe('esquemaDeCategoria', () => {
  it('acepta un nombre, un color de la paleta y un ícono', () => {
    expect(esquemaDeCategoria.parse({ nombre: ' Comida ', tono: 'durazno', icono: '🍜' })).toEqual({
      nombre: 'Comida',
      tono: 'durazno',
      icono: '🍜',
    });
  });

  it('rechaza un color que no está en la paleta', () => {
    const lectura = esquemaDeCategoria.safeParse({ nombre: 'Comida', tono: '#ff0000', icono: '🍜' });

    expect(lectura.error?.issues[0]?.message).toBe('Elige un color.');
  });
});
