import { describe, expect, it } from 'vitest';
import { leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDePeriodo, fechasDeLaOpcion, mesDe, opcionDe, quincenaDe } from './periodo';

describe('mesDe', () => {
  it('propone el mes completo de la fecha dada, con su nombre', () => {
    expect(mesDe(new Date(2026, 11, 14))).toEqual({ nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' });
  });

  it('respeta los meses cortos y los años bisiestos', () => {
    expect(mesDe(new Date(2028, 1, 10)).termina).toBe('2028-02-29');
  });
});

describe('quincenaDe', () => {
  it('del 1 al 15 propone la primera quincena del mes', () => {
    expect(quincenaDe(new Date(2026, 11, 15))).toEqual({ inicia: '2026-12-01', termina: '2026-12-15' });
  });

  it('del 16 en adelante propone del 16 al último día del mes', () => {
    expect(quincenaDe(new Date(2026, 11, 16))).toEqual({ inicia: '2026-12-16', termina: '2026-12-31' });
  });

  it('la segunda quincena de febrero termina en el último día del mes', () => {
    expect(quincenaDe(new Date(2027, 1, 20))).toEqual({ inicia: '2027-02-16', termina: '2027-02-28' });
  });
});

describe('fechasDeLaOpcion', () => {
  it('Este mes da del 1 al último día del mes actual', () => {
    expect(fechasDeLaOpcion('mes', new Date(2026, 11, 14))).toMatchObject({ inicia: '2026-12-01', termina: '2026-12-31' });
  });

  it('Esta quincena da la quincena en la que cae hoy', () => {
    expect(fechasDeLaOpcion('quincena', new Date(2026, 11, 20))).toEqual({ inicia: '2026-12-16', termina: '2026-12-31' });
  });
});

describe('opcionDe', () => {
  it('reconoce unas fechas guardadas como el mes, la quincena u otras fechas', () => {
    const hoy = new Date(2026, 11, 14);
    expect(opcionDe({ inicia: '2026-12-01', termina: '2026-12-31' }, hoy)).toBe('mes');
    expect(opcionDe({ inicia: '2026-12-01', termina: '2026-12-15' }, hoy)).toBe('quincena');
    expect(opcionDe({ inicia: '2026-12-05', termina: '2027-01-04' }, hoy)).toBe('otras');
  });
});

describe('esquemaDePeriodo', () => {
  it('sin nombre usa el nombre del mes en que empieza', () => {
    expect(leerFormulario(esquemaDePeriodo, { nombre: '  ', inicia: '2026-12-01', termina: '2026-12-31' })).toEqual({
      ok: true,
      datos: { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' },
    });
  });

  it('rechaza un periodo que termina antes de empezar y lo marca en la fecha de término', () => {
    expect(leerFormulario(esquemaDePeriodo, { nombre: '', inicia: '2026-12-15', termina: '2026-12-01' })).toEqual({
      ok: false,
      errores: { termina: 'El periodo debe terminar después de empezar.' },
    });
  });

  it('pide fechas cuando faltan', () => {
    const lectura = leerFormulario(esquemaDePeriodo, { nombre: 'Quincena', inicia: '', termina: '' });

    expect(lectura).toEqual({ ok: false, errores: { inicia: 'Elige una fecha.', termina: 'Elige una fecha.' } });
  });
});
