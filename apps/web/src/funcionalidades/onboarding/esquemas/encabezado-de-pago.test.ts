import { describe, expect, it } from 'vitest';
import { esquemaDeEncabezado, fechaDentroDelPeriodo } from './encabezado-de-pago';

const periodo = { inicia: '2026-12-01', termina: '2026-12-31' };

describe('encabezado del pago', () => {
  it('lee total, cuenta, fecha y descripción', () => {
    expect(esquemaDeEncabezado.parse({ total: '1,200', cuentaId: 'c1', fecha: '2026-12-14', descripcion: ' Súper ' })).toEqual({
      total: 120_000n,
      cuentaId: 'c1',
      fecha: '2026-12-14',
      descripcion: 'Súper',
    });
  });

  it('un total en cero pide cuánto fue', () => {
    const lectura = esquemaDeEncabezado.safeParse({ total: '0', cuentaId: 'c1', fecha: '2026-12-14', descripcion: 'Súper' });

    expect(lectura.error?.issues[0]?.message).toBe('Escribe cuánto fue.');
  });

  it('propone hoy si cae en el periodo, y si no, la orilla más cercana', () => {
    expect(fechaDentroDelPeriodo(periodo, '2026-12-14')).toBe('2026-12-14');
    expect(fechaDentroDelPeriodo(periodo, '2026-11-20')).toBe('2026-12-01');
    expect(fechaDentroDelPeriodo(periodo, '2027-01-02')).toBe('2026-12-31');
  });
});
