import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { datosDe, leerFormulario } from './leer-formulario';

const esquema = z.object({ nombre: z.string().min(1, { error: 'Ponle un nombre.' }), dia: z.coerce.number().max(31, { error: 'Máximo 31.' }) });

describe('leerFormulario', () => {
  it('con datos válidos regresa los datos ya transformados por el esquema', () => {
    expect(leerFormulario(esquema, { nombre: 'Sueldo', dia: '15' })).toEqual({ ok: true, datos: { nombre: 'Sueldo', dia: 15 } });
  });

  it('con datos inválidos regresa un mensaje por campo', () => {
    expect(leerFormulario(esquema, { nombre: '', dia: '40' })).toEqual({ ok: false, errores: { nombre: 'Ponle un nombre.', dia: 'Máximo 31.' } });
  });
});

describe('datosDe', () => {
  it('convierte un FormData en un objeto con los nombres de los campos', () => {
    const formulario = new FormData();
    formulario.set('nombre', 'Sueldo');

    expect(datosDe(formulario)).toEqual({ nombre: 'Sueldo' });
  });
});
