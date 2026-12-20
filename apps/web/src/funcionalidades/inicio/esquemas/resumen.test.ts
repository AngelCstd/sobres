import { describe, expect, it } from 'vitest';
import { AVISOS_DE_PRUEBA, resumenEnJson } from '../servicios/resumen-de-prueba';
import { esquemaDelResumen } from './resumen';

describe('esquemaDelResumen', () => {
  it('convierte los montos de texto en centavos bigint', () => {
    const leido = esquemaDelResumen.parse(resumenEnJson());
    expect(leido.dinero.tienes).toBe(910000n);
    expect(leido.ultimosMovimientos[0]?.monto).toBe(-120000n);
  });

  it('ignora avisos de un tipo que todavía no conoce sin tirar el resumen', () => {
    const leido = esquemaDelResumen.parse(resumenEnJson({ avisos: [{ tipo: 'algo_nuevo', x: 1 }, ...AVISOS_DE_PRUEBA] }));
    expect(leido.avisos.map((aviso) => aviso.tipo)).toEqual(['sobre_en_negativo', 'pago_de_tarjeta', 'sobre_por_acabarse', 'te_deben']);
  });

  it('rechaza un monto que no está en centavos', () => {
    expect(esquemaDelResumen.safeParse(resumenEnJson({ porRepartir: '12.50' })).success).toBe(false);
  });
});
