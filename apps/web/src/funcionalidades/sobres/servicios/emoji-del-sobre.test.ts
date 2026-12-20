import { describe, expect, it } from 'vitest';
import { esquemaDeSobres } from '../esquemas/sobres';
import { detalleDelSobre } from './detalle-del-sobre';
import { ICONO_DE_SOBRE, pantallaDeSobres } from './pantalla-de-sobres';
import { SOBRES_EN_JSON } from './sobres-de-prueba';

const sobres = esquemaDeSobres.parse(SOBRES_EN_JSON.map((fila) => (fila.sobre.id === 's-comida' ? { ...fila, sobre: { ...fila.sobre, icono: null } } : fila)));

describe('emoji del sobre', () => {
  it('la lista enseña el emoji que viene del back y uno genérico cuando es null', () => {
    const iconos = pantallaDeSobres(sobres, []).paraGastar.map((fila) => [fila.nombre, fila.icono]);
    expect(iconos).toContainEqual(['Súper', '🥦']);
    expect(iconos).toContainEqual(['Comida', ICONO_DE_SOBRE]);
  });

  it('el detalle enseña el emoji del sobre', () => {
    const vet = sobres.find((fila) => fila.sobre.id === 's-vet');
    if (vet === undefined) {
      throw new TypeError('falta el sobre del veterinario');
    }
    expect(detalleDelSobre(vet, [], '2026-12-19').icono).toBe('🐱');
  });
});
