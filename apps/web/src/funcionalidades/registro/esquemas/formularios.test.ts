import { describe, expect, it } from 'vitest';
import { leerFormulario } from '@/compartido/formularios/leer-formulario';
import { dentroDelPeriodo, esquemaDePrestamo, esquemaDeTransferencia } from './formularios';

const base = { monto: '100', fecha: '2026-12-16', descripcion: '', nota: '' };

describe('esquemas de los formularios', () => {
  it('pasar entre cuentas no deja elegir la misma cuenta dos veces', () => {
    expect(leerFormulario(esquemaDeTransferencia, { ...base, origenId: 'a', destinoId: 'a' })).toEqual({
      ok: false,
      errores: { destinoId: 'Elige una cuenta distinta a la de origen.' },
    });
  });

  it('préstamo pide sobre solo cuando tú prestas, y pide elegir qué pasó', () => {
    const datos = { ...base, personaId: 'p', cuentaId: 'c', sobreId: '' };
    expect(leerFormulario(esquemaDePrestamo, { ...datos, direccion: 'yo_preste' })).toEqual({ ok: false, errores: { sobreId: 'Elige de qué sobre sale.' } });
    expect(leerFormulario(esquemaDePrestamo, { ...datos, direccion: 'me_prestaron' }).ok).toBe(true);
    expect(leerFormulario(esquemaDePrestamo, { ...datos, direccion: '' })).toMatchObject({ ok: false, errores: { direccion: 'Elige si prestaste o te prestaron.' } });
  });

  it('una fecha fuera del periodo no cuenta', () => {
    const periodo = { inicia: '2026-12-01', termina: '2026-12-31' };
    expect(dentroDelPeriodo(periodo, '2026-12-31')).toBe(true);
    expect(dentroDelPeriodo(periodo, '2027-01-01')).toBe(false);
  });
});
