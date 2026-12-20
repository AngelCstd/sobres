import { describe, expect, it } from 'vitest';
import { leerResumen } from './leer-resumen';
import { resumenEnJson } from './resumen-de-prueba';

describe('leerResumen', () => {
  it('con respuesta válida devuelve la pantalla lista', () => {
    const resultado = leerResumen({ ok: true, datos: resumenEnJson() });
    expect(resultado.tipo).toBe('listo');
  });

  it('si el back dice que no hay periodo abierto lo distingue de un error', () => {
    expect(leerResumen({ ok: false, codigo: 'SIN_PERIODO_ABIERTO', mensaje: null })).toEqual({ tipo: 'sin_periodo' });
  });

  it('un fallo de red o una respuesta con forma rara es error', () => {
    expect(leerResumen({ ok: false, codigo: 'SIN_CONEXION', mensaje: null })).toEqual({ tipo: 'error' });
    expect(leerResumen({ ok: true, datos: { hola: 1 } })).toEqual({ tipo: 'error' });
  });
});
