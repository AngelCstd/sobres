import { describe, expect, it } from 'vitest';
import { resultadoDelRegistro } from './resultado-del-registro';

describe('resultadoDelRegistro', () => {
  it('lee el id de la transacción cuando sale bien', () => {
    expect(resultadoDelRegistro({ ok: true, datos: { transaccionId: 't1', periodoId: 'p1', capturaTardia: false } })).toEqual({ tipo: 'listo', transaccionId: 't1' });
  });

  it('PERIODO_VENCIDO, PERIODO_CERRADO y SIN_PERIODO_PARA_LA_FECHA piden cerrar el periodo', () => {
    for (const codigo of ['PERIODO_VENCIDO', 'PERIODO_CERRADO', 'SIN_PERIODO_PARA_LA_FECHA']) {
      expect(resultadoDelRegistro({ ok: false, codigo, mensaje: null })).toEqual({ tipo: 'periodo_terminado' });
    }
  });

  it('traduce los códigos conocidos y si no, usa el mensaje del back o uno genérico', () => {
    expect(resultadoDelRegistro({ ok: false, codigo: 'SIN_CONEXION', mensaje: null })).toEqual({ tipo: 'error', mensaje: 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.' });
    expect(resultadoDelRegistro({ ok: false, codigo: 'OTRO', mensaje: 'Detalle' })).toEqual({ tipo: 'error', mensaje: 'Detalle' });
    expect(resultadoDelRegistro({ ok: true, datos: {} })).toEqual({ tipo: 'error', mensaje: 'Algo falló del otro lado. Inténtalo otra vez.' });
  });
});
