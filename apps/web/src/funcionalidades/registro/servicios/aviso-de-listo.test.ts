import { describe, expect, it } from 'vitest';
import { avanzarAviso } from './aviso-de-listo';

const visible = avanzarAviso(null, { tipo: 'mostrar', texto: 'Listo, gasto de $350 guardado', transaccionId: 't1' });

describe('avanzarAviso', () => {
  it('mostrar deja el aviso visible con su texto y la transacción a deshacer', () => {
    expect(visible).toEqual({ texto: 'Listo, gasto de $350 guardado', transaccionId: 't1', fase: 'visible', error: null });
  });

  it('deshacer pasa por deshaciendo y termina en deshecho; si falla vuelve a visible con el error', () => {
    const deshaciendo = avanzarAviso(visible, { tipo: 'deshacer' });
    expect(deshaciendo?.fase).toBe('deshaciendo');
    expect(avanzarAviso(deshaciendo, { tipo: 'deshecho', error: null })?.fase).toBe('deshecho');
    expect(avanzarAviso(deshaciendo, { tipo: 'deshecho', error: 'No se pudo' })).toMatchObject({ fase: 'visible', error: 'No se pudo' });
  });

  it('no se cierra mientras está deshaciendo, para no perder el resultado', () => {
    const deshaciendo = avanzarAviso(visible, { tipo: 'deshacer' });
    expect(avanzarAviso(deshaciendo, { tipo: 'cerrar' })).toBe(deshaciendo);
    expect(avanzarAviso(visible, { tipo: 'cerrar' })).toBeNull();
  });
});
