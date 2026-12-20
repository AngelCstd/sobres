import { esIconoDeCategoria } from '@presupuestos/dominio/categorias';
import { describe, expect, it } from 'vitest';
import { GRUPOS_DE_ICONOS, ICONOS } from './catalogo-de-iconos';

describe('catálogo de íconos', () => {
  it('cada ícono del catálogo lo acepta la validación del dominio', () => {
    expect(ICONOS.filter((icono) => !esIconoDeCategoria(icono))).toEqual([]);
  });

  it('ningún ícono se repite entre grupos', () => {
    expect(new Set(ICONOS).size).toBe(ICONOS.length);
  });

  it('es una lista grande, de al menos 120 íconos, sin grupos vacíos', () => {
    expect(ICONOS.length).toBeGreaterThanOrEqual(120);
    expect(GRUPOS_DE_ICONOS.every((grupo) => grupo.iconos.length > 0)).toBe(true);
  });

  it('el primer ícono sigue siendo el de comida, que es el que se elige por defecto', () => {
    expect(ICONOS[0]).toBe('🍜');
  });
});
