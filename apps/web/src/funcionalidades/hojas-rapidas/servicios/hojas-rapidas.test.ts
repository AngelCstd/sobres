import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { ajusteDelSaldo, faltaPorApartar, pedidoDeAjuste, pedidoDeApartar, pedidoDeLePague, pedidoDeMePago, pedidoDePagarTarjeta, repartoDelPago, sugerenciasDePago } from './hojas-rapidas';

const azul = { debes: centavos(485000n), delCorte: centavos(420000n), fechaLimite: '2026-12-23', apartado: centavos(380000n) };

describe('pedidos de las hojas rápidas', () => {
  it('"Le pagué" manda a /pagos-de-deuda la persona, la cuenta, el sobre y el monto en centavos', () => {
    expect(pedidoDeLePague({ persona: { id: 'p-ian', nombre: 'Ian' }, cuentaId: 'c-efe', sobreId: 's-salidas', monto: centavos(30000n) })).toEqual({
      tipo: 'pago_deuda',
      cuerpo: { cuentaEfectivoId: 'c-efe', cuentaPersonaId: 'p-ian', sobreOrigenId: 's-salidas', montoCentavos: '30000', fecha: null, descripcion: 'Le pagaste a Ian', notas: null },
    });
  });

  it('"Me pagó" es un cobro a la cuenta donde entró', () => {
    expect(pedidoDeMePago({ persona: { id: 'p-sofi', nombre: 'Sofi' }, cuentaId: 'c-bbva', monto: centavos(45000n) })).toMatchObject({
      tipo: 'cobro',
      cuerpo: { cuentaEfectivoId: 'c-bbva', cuentaPersonaId: 'p-sofi', montoCentavos: '45000', descripcion: 'Sofi te pagó' },
    });
  });

  it('pagar la tarjeta es pasar dinero a la tarjeta; apartar es mover al sobre de pago; ajustar manda el saldo real', () => {
    expect(pedidoDePagarTarjeta({ tarjeta: { id: 't-azul', nombre: 'Azul' }, cuentaId: 'c-bbva', monto: centavos(420000n) })).toMatchObject({
      tipo: 'pago_tarjeta',
      cuerpo: { cuentaOrigenId: 'c-bbva', cuentaDestinoId: 't-azul', montoCentavos: '420000', sobreDelFaltanteId: null, descripcion: 'Pago de Azul' },
    });
    expect(pedidoDeApartar({ origenId: 's-repartir', pagoId: 's-pago-azul', monto: centavos(40000n) })).toEqual({
      tipo: 'apartar',
      cuerpo: { sobreOrigenId: 's-repartir', sobreDestinoId: 's-pago-azul', montoCentavos: '40000', fecha: null },
    });
    expect(pedidoDeAjuste({ cuentaId: 'c-bbva', saldoReal: centavos(-500n), sobreId: null })).toEqual({
      tipo: 'ajuste',
      cuerpo: { cuentaId: 'c-bbva', saldoRealCentavos: '-500', sobreId: null, notas: null },
    });
  });
});

describe('cuentas de la tarjeta', () => {
  it('sugiere pagar lo del corte, todo lo que debes u otra cantidad', () => {
    expect(sugerenciasDePago(azul).map((opcion) => [opcion.texto, opcion.monto])).toEqual([
      ['Lo del corte', 420000n],
      ['Todo lo que debo', 485000n],
      ['Otra cantidad', null],
    ]);
    expect(sugerenciasDePago({ ...azul, delCorte: null }).map((opcion) => opcion.valor)).toEqual(['todo', 'otra']);
  });

  it('explica cuánto sale de lo apartado y cuánto de lo que tienes sin sobre', () => {
    expect(repartoDelPago(centavos(420000n), azul.apartado)).toBe('Tienes $3,800 apartado para esta tarjeta. Los otros $400 salen de lo que tienes sin sobre.');
    expect(repartoDelPago(centavos(100000n), azul.apartado)).toBe('Sale todo de los $3,800 que tienes apartados para esta tarjeta.');
  });

  it('lo que falta por apartar es el corte menos lo apartado, nunca negativo', () => {
    expect(faltaPorApartar(azul)).toBe(40000n);
    expect(faltaPorApartar({ ...azul, apartado: centavos(500000n) })).toBe(0n);
  });
});

describe('ajustar saldo', () => {
  it('si tienes menos que en la app es un gasto "Ajuste"; si tienes más entra a Por repartir', () => {
    expect(ajusteDelSaldo('efectivo', centavos(1250000n), centavos(1200000n))).toMatchObject({ saldoReal: 1200000n, diferencia: -50000n, falta: true });
    expect(ajusteDelSaldo('efectivo', centavos(1250000n), centavos(1300000n))).toMatchObject({ diferencia: 50000n, falta: false, texto: 'Los $500 de más entran a Por repartir.' });
  });

  it('en la tarjeta escribes lo que debes y se manda como saldo negativo', () => {
    expect(ajusteDelSaldo('tarjeta', centavos(-420000n), centavos(450000n))).toMatchObject({ saldoReal: -450000n, diferencia: -30000n, falta: true });
  });
});
