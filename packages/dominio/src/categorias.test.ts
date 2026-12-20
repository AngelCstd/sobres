import { describe, expect, it } from 'vitest';
import { COLORES_DE_CATEGORIA, esColorDeCategoria, esIconoDeCategoria } from './categorias.js';

describe('colores de categoría', () => {
  it('la paleta tiene los 7 tonos del diseño, en orden', () => {
    expect(COLORES_DE_CATEGORIA).toEqual(['durazno', 'cielo', 'rosa', 'salvia', 'vainilla', 'lavanda', 'terracota']);
  });

  it('un tono de la paleta es color de categoría', () => {
    expect(esColorDeCategoria('salvia')).toBe(true);
  });

  it('un hex o un tono fuera de la paleta no es color de categoría', () => {
    expect(esColorDeCategoria('#ff0000')).toBe(false);
    expect(esColorDeCategoria('Salvia')).toBe(false);
  });
});

describe('íconos de categoría', () => {
  it('un solo emoji es ícono de categoría', () => {
    expect(esIconoDeCategoria('🐱')).toBe(true);
  });

  it('un emoji compuesto de varias piezas cuenta como un solo ícono', () => {
    expect(esIconoDeCategoria('👩‍🍳')).toBe(true);
    expect(esIconoDeCategoria('🇲🇽')).toBe(true);
  });

  it('dos emojis juntos no son un ícono', () => {
    expect(esIconoDeCategoria('🐱🐶')).toBe(false);
  });

  it('una letra, un texto o un vacío no son ícono', () => {
    expect(esIconoDeCategoria('a')).toBe(false);
    expect(esIconoDeCategoria('café')).toBe(false);
    expect(esIconoDeCategoria('')).toBe(false);
  });
});
