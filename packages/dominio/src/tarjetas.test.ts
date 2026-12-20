import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import { DiaDeTarjetaInvalido } from './errores.js';
import { cicloDeTarjeta, cuentaDelCorte, type MovimientoDeTarjeta } from './tarjetas.js';

const movimiento = (fecha: string, monto: bigint): MovimientoDeTarjeta => ({ fecha, monto: centavos(monto) });

describe('cicloDeTarjeta', () => {
  it('con corte el 5 y límite el 25, el 10 de junio el último corte fue el 5 y se paga el 25 de junio', () => {
    expect(cicloDeTarjeta('2025-06-10', { diaDeCorte: 5, diaLimite: 25 })).toEqual({
      ultimoCorte: '2025-06-05',
      siguienteCorte: '2025-07-05',
      fechaLimite: '2025-06-25',
      diasParaLaFechaLimite: 15,
    });
  });

  it('antes del corte del mes, el último corte es el del mes anterior', () => {
    expect(cicloDeTarjeta('2025-06-03', { diaDeCorte: 5, diaLimite: 25 })).toMatchObject({
      ultimoCorte: '2025-05-05',
      fechaLimite: '2025-05-25',
      diasParaLaFechaLimite: -9,
    });
  });

  it('el mismo día del corte ya cuenta como último corte', () => {
    expect(cicloDeTarjeta('2025-06-05', { diaDeCorte: 5, diaLimite: 25 })).toMatchObject({ ultimoCorte: '2025-06-05' });
  });

  it('si el día límite es menor que el de corte, la fecha límite cae el mes siguiente', () => {
    expect(cicloDeTarjeta('2025-06-20', { diaDeCorte: 18, diaLimite: 8 })).toMatchObject({
      ultimoCorte: '2025-06-18',
      fechaLimite: '2025-07-08',
      diasParaLaFechaLimite: 18,
    });
  });

  it('un corte el 31 cae el último día de los meses cortos', () => {
    expect(cicloDeTarjeta('2025-03-10', { diaDeCorte: 31, diaLimite: 20 })).toMatchObject({
      ultimoCorte: '2025-02-28',
      siguienteCorte: '2025-03-31',
      fechaLimite: '2025-03-20',
    });
  });

  it('el ciclo cruza de diciembre a enero', () => {
    expect(cicloDeTarjeta('2025-12-28', { diaDeCorte: 20, diaLimite: 10 })).toMatchObject({
      ultimoCorte: '2025-12-20',
      siguienteCorte: '2026-01-20',
      fechaLimite: '2026-01-10',
      diasParaLaFechaLimite: 13,
    });
  });

  it.each([
    ['corte en cero', { diaDeCorte: 0, diaLimite: 10 }],
    ['límite en 32', { diaDeCorte: 5, diaLimite: 32 }],
    ['día con decimales', { diaDeCorte: 5.5, diaLimite: 10 }],
  ])('rechaza %s', (_caso, dias) => {
    expect(() => cicloDeTarjeta('2025-06-10', dias)).toThrow(DiaDeTarjetaInvalido);
  });
});

describe('cuentaDelCorte', () => {
  it('lo que se debía al corte es lo que hay que pagar, y lo gastado después cuenta aparte', () => {
    expect(
      cuentaDelCorte([movimiento('2025-05-20', -3_000n), movimiento('2025-06-05', -1_000n), movimiento('2025-06-08', -500n)], '2025-06-05'),
    ).toEqual({ porPagarDelCorte: 4_000n, gastadoDesdeElCorte: 500n });
  });

  it('lo abonado después del corte baja lo que falta pagar del corte', () => {
    expect(cuentaDelCorte([movimiento('2025-06-01', -4_000n), movimiento('2025-06-10', 1_500n)], '2025-06-05')).toEqual({
      porPagarDelCorte: 2_500n,
      gastadoDesdeElCorte: 0n,
    });
  });

  it('si ya se pagó todo el corte, no falta nada aunque se haya pagado de más', () => {
    expect(cuentaDelCorte([movimiento('2025-06-01', -4_000n), movimiento('2025-06-10', 6_000n)], '2025-06-05')).toEqual({
      porPagarDelCorte: 0n,
      gastadoDesdeElCorte: 0n,
    });
  });

  it('una tarjeta sin movimientos no debe nada', () => {
    expect(cuentaDelCorte([], '2025-06-05')).toEqual({ porPagarDelCorte: 0n, gastadoDesdeElCorte: 0n });
  });
});
