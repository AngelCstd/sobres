import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import { calcularEstadoDeSobre, type MovimientoDeSobre } from './estado-sobre.js';

const mov = (monto: bigint, clase: MovimientoDeSobre['clase'], periodoId = 'junio'): MovimientoDeSobre => ({
  monto: centavos(monto),
  clase,
  periodoId,
});

describe('sobre de gasto', () => {
  const comida = { tipo: 'gasto', montoObjetivo: centavos(6_000n) } as const;

  it('muestra asignado, gastado, lo que falta asignar y lo disponible', () => {
    expect(
      calcularEstadoDeSobre({
        sobre: comida,
        periodoId: 'junio',
        movimientos: [mov(4_000n, 'asignacion'), mov(-1_500n, 'gasto'), mov(-500n, 'gasto')],
      }),
    ).toEqual({ tipo: 'gasto', asignado: 4_000n, gastado: 2_000n, falta: 2_000n, disponible: 2_000n });
  });

  it('lo que falta nunca es negativo cuando asigné de más', () => {
    const estado = calcularEstadoDeSobre({ sobre: comida, periodoId: 'junio', movimientos: [mov(7_000n, 'asignacion')] });
    expect(estado).toMatchObject({ falta: 0n });
  });

  it('dinero movido desde otro sobre cuenta como asignado, y el que sale lo resta', () => {
    const estado = calcularEstadoDeSobre({
      sobre: comida,
      periodoId: 'junio',
      movimientos: [mov(3_000n, 'asignacion'), mov(500n, 'mover'), mov(-200n, 'mover')],
    });
    expect(estado).toMatchObject({ asignado: 3_300n });
  });

  it('un préstamo o un pago de deuda hecho desde el sobre cuenta como gastado', () => {
    const estado = calcularEstadoDeSobre({
      sobre: comida,
      periodoId: 'junio',
      movimientos: [mov(3_000n, 'asignacion'), mov(-300n, 'prestamo'), mov(-200n, 'pago_deuda')],
    });
    expect(estado).toMatchObject({ gastado: 500n, disponible: 2_500n });
  });

  it('un gasto corregido deja de contar como gastado', () => {
    const estado = calcularEstadoDeSobre({
      sobre: comida,
      periodoId: 'junio',
      movimientos: [mov(1_000n, 'asignacion'), mov(-400n, 'gasto'), mov(400n, 'gasto')],
    });
    expect(estado).toMatchObject({ gastado: 0n, disponible: 1_000n });
  });

  it('asignado y gastado solo cuentan el periodo pedido; disponible arrastra todo', () => {
    const estado = calcularEstadoDeSobre({
      sobre: comida,
      periodoId: 'julio',
      movimientos: [mov(1_000n, 'asignacion', 'junio'), mov(-1_300n, 'gasto', 'junio'), mov(2_000n, 'asignacion', 'julio')],
    });
    expect(estado).toEqual({ tipo: 'gasto', asignado: 2_000n, gastado: 0n, falta: 4_000n, disponible: 1_700n });
  });

  it('un sobre sin movimientos muestra todo en cero y le falta la meta completa', () => {
    expect(calcularEstadoDeSobre({ sobre: comida, periodoId: 'junio', movimientos: [] })).toEqual({
      tipo: 'gasto',
      asignado: 0n,
      gastado: 0n,
      falta: 6_000n,
      disponible: 0n,
    });
  });
});

describe('sobre de ahorro acumulativo', () => {
  const gatitos = { tipo: 'ahorro', montoObjetivo: centavos(1_000n) } as const;

  it('muestra lo aportado este periodo, lo que falta y el total acumulado de todos los periodos', () => {
    expect(
      calcularEstadoDeSobre({
        sobre: gatitos,
        periodoId: 'agosto',
        movimientos: [
          mov(1_000n, 'asignacion', 'junio'),
          mov(1_000n, 'asignacion', 'julio'),
          mov(-800n, 'gasto', 'julio'),
          mov(600n, 'asignacion', 'agosto'),
        ],
      }),
    ).toEqual({ tipo: 'ahorro', aportadoEstePeriodo: 600n, falta: 400n, acumulado: 1_800n });
  });

  it('no incluye el campo gastado', () => {
    const estado = calcularEstadoDeSobre({ sobre: gatitos, periodoId: 'junio', movimientos: [mov(-100n, 'gasto')] });
    expect(estado).not.toHaveProperty('gastado');
  });
});
