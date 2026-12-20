import { describe, expect, it } from 'vitest';
import {
  FechaInvalida,
  MovimientosFueraDelPeriodo,
  PeriodoNoContiguo,
  PeriodoYaCerrado,
  RangoDePeriodoInvalido,
} from './errores.js';
import {
  ahorroPorPeriodo,
  nombrePorDefecto,
  periodoSiguiente,
  seSolapan,
  sigueAlAnterior,
  terminoSugerido,
  validarEdicionDeFechas,
  validarFecha,
  validarRango,
} from './periodos.js';

describe('nombrePorDefecto', () => {
  it('usa el mes y año en que empieza el periodo, en español', () => {
    expect(nombrePorDefecto('2025-06-15')).toBe('Junio 2025');
  });

  it('funciona en enero y diciembre', () => {
    expect(nombrePorDefecto('2026-01-01')).toBe('Enero 2026');
    expect(nombrePorDefecto('2025-12-31')).toBe('Diciembre 2025');
  });
});

describe('terminoSugerido', () => {
  it('empezando en el día de pago, termina un día antes del día de pago del mes siguiente', () => {
    expect(terminoSugerido('2025-06-15', 15)).toBe('2025-07-14');
  });

  it('con día de pago 1, termina el último día del mes', () => {
    expect(terminoSugerido('2025-02-01', 1)).toBe('2025-02-28');
  });

  it('cruza de diciembre a enero del año siguiente', () => {
    expect(terminoSugerido('2025-12-20', 20)).toBe('2026-01-19');
  });

  it('si el mes siguiente es más corto, el pago cae en su último día', () => {
    expect(terminoSugerido('2025-01-31', 31)).toBe('2025-02-27');
  });

  it('respeta los años bisiestos', () => {
    expect(terminoSugerido('2024-01-30', 30)).toBe('2024-02-28');
  });

  it('empezando antes del día de pago, termina un día antes del pago de ese mismo mes', () => {
    expect(terminoSugerido('2025-06-10', 15)).toBe('2025-06-14');
  });

  it('empezando después del día de pago, termina un día antes del pago del mes siguiente', () => {
    expect(terminoSugerido('2025-06-20', 15)).toBe('2025-07-14');
  });

  it('con día de pago 31, febrero no recorre los meses siguientes', () => {
    expect(terminoSugerido('2025-02-28', 31)).toBe('2025-03-30');
  });
});

describe('periodoSiguiente', () => {
  it('empieza el día después de que termina el anterior y dura hasta el siguiente día de pago', () => {
    expect(periodoSiguiente('2025-07-14', 15)).toEqual({ inicia: '2025-07-15', termina: '2025-08-14' });
  });

  it('cruza de año', () => {
    expect(periodoSiguiente('2025-12-31', 1)).toEqual({ inicia: '2026-01-01', termina: '2026-01-31' });
  });

  it('encadenado doce veces con día de pago 31 siempre empieza el último día del mes o el 31', () => {
    let rango = { inicia: '2025-01-31', termina: terminoSugerido('2025-01-31', 31) };
    const inicios = [rango.inicia];
    for (let vez = 0; vez < 12; vez += 1) {
      rango = periodoSiguiente(rango.termina, 31);
      inicios.push(rango.inicia);
    }
    expect(inicios).toEqual([
      '2025-01-31',
      '2025-02-28',
      '2025-03-31',
      '2025-04-30',
      '2025-05-31',
      '2025-06-30',
      '2025-07-31',
      '2025-08-31',
      '2025-09-30',
      '2025-10-31',
      '2025-11-30',
      '2025-12-31',
      '2026-01-31',
    ]);
  });
});

describe('sigueAlAnterior', () => {
  it('acepta solo el día inmediato después del término anterior', () => {
    expect(sigueAlAnterior('2025-07-15', '2025-07-14')).toBe(true);
    expect(sigueAlAnterior('2025-07-16', '2025-07-14')).toBe(false);
    expect(sigueAlAnterior('2025-03-01', '2025-02-28')).toBe(true);
  });
});

describe('validarRango', () => {
  it('acepta un periodo de un solo día', () => {
    expect(() => {
      validarRango({ inicia: '2025-06-15', termina: '2025-06-15' });
    }).not.toThrow();
  });

  it('rechaza un periodo que termina antes de empezar', () => {
    expect(() => {
      validarRango({ inicia: '2025-06-15', termina: '2025-06-14' });
    }).toThrow(RangoDePeriodoInvalido);
  });

  it.each(['2025-02-30', '2025-13-01', '15/06/2025', ''])('rechaza la fecha inválida "%s"', (fecha) => {
    expect(() => {
      validarRango({ inicia: fecha, termina: '2025-12-31' });
    }).toThrow(FechaInvalida);
  });
});

describe('seSolapan', () => {
  const junio = { inicia: '2025-06-15', termina: '2025-07-14' };

  it('detecta dos periodos que comparten días', () => {
    expect(seSolapan(junio, { inicia: '2025-07-01', termina: '2025-07-31' })).toBe(true);
  });

  it('detecta que compartir un solo día ya es solaparse', () => {
    expect(seSolapan(junio, { inicia: '2025-07-14', termina: '2025-08-13' })).toBe(true);
  });

  it('dos periodos seguidos sin días en común no se solapan', () => {
    expect(seSolapan(junio, { inicia: '2025-07-15', termina: '2025-08-14' })).toBe(false);
  });

  it('detecta un periodo completamente dentro de otro', () => {
    expect(seSolapan(junio, { inicia: '2025-06-20', termina: '2025-06-25' })).toBe(true);
  });
});

describe('validarFecha', () => {
  it('acepta una fecha real y rechaza el 29 de febrero de un año no bisiesto', () => {
    expect(() => {
      validarFecha('2024-02-29');
    }).not.toThrow();
    expect(() => {
      validarFecha('2025-02-29');
    }).toThrow(FechaInvalida);
  });
});

describe('validarEdicionDeFechas', () => {
  const diciembre = {
    actual: { inicia: '2026-12-01', termina: '2026-12-31', cerrado: false },
    nuevo: { inicia: '2026-12-01', termina: '2027-01-14' },
    terminaElAnterior: '2026-11-30',
    fechasDelPeriodo: { primera: '2026-12-02', ultima: '2026-12-19' },
  };

  it('acepta alargar el periodo abierto cuando sigue pegado al anterior', () => {
    expect(() => {
      validarEdicionDeFechas(diciembre);
    }).not.toThrow();
  });

  it('rechaza editar un periodo cerrado', () => {
    expect(() => {
      validarEdicionDeFechas({ ...diciembre, actual: { ...diciembre.actual, cerrado: true } });
    }).toThrow(PeriodoYaCerrado);
  });

  it('rechaza mover el inicio si deja de empezar el día después del periodo anterior', () => {
    expect(() => {
      validarEdicionDeFechas({ ...diciembre, nuevo: { inicia: '2026-12-02', termina: '2026-12-31' } });
    }).toThrow(PeriodoNoContiguo);
  });

  it('el primer periodo sí puede mover su inicio', () => {
    expect(() => {
      validarEdicionDeFechas({ ...diciembre, terminaElAnterior: null, nuevo: { inicia: '2026-11-25', termina: '2026-12-31' } });
    }).not.toThrow();
  });

  it('rechaza acortar el periodo si deja fuera un movimiento ya registrado', () => {
    expect(() => {
      validarEdicionDeFechas({ ...diciembre, nuevo: { inicia: '2026-12-01', termina: '2026-12-15' } });
    }).toThrow(MovimientosFueraDelPeriodo);
  });

  it('rechaza empezar después del primer movimiento del periodo', () => {
    expect(() => {
      validarEdicionDeFechas({ ...diciembre, terminaElAnterior: null, nuevo: { inicia: '2026-12-05', termina: '2026-12-31' } });
    }).toThrow(MovimientosFueraDelPeriodo);
  });

  it('rechaza un fin antes del inicio', () => {
    expect(() => {
      validarEdicionDeFechas({ ...diciembre, nuevo: { inicia: '2026-12-01', termina: '2026-11-30' } });
    }).toThrow(RangoDePeriodoInvalido);
  });
});

describe('ahorroPorPeriodo', () => {
  const periodos = [
    { id: 'dic', nombre: 'Diciembre', inicia: '2026-12-01', termina: '2026-12-31', cerrado: false },
    { id: 'oct', nombre: 'Octubre', inicia: '2026-10-01', termina: '2026-10-31', cerrado: true },
    { id: 'nov', nombre: 'Noviembre', inicia: '2026-11-01', termina: '2026-11-30', cerrado: true },
  ];

  it('ordena del más antiguo al más reciente y va sumando el acumulado', () => {
    const ahorro = ahorroPorPeriodo(
      periodos,
      new Map([
        ['oct', 100_000n],
        ['nov', 50_000n],
        ['dic', -20_000n],
      ]),
    );
    expect(ahorro.map((periodo) => [periodo.id, periodo.ahorrado, periodo.acumulado])).toEqual([
      ['oct', 100_000n, 100_000n],
      ['nov', 50_000n, 150_000n],
      ['dic', -20_000n, 130_000n],
    ]);
  });

  it('un periodo sin movimientos de ahorro cuenta como cero y conserva el acumulado', () => {
    const ahorro = ahorroPorPeriodo(periodos, new Map([['oct', 100_000n]]));
    expect(ahorro.map((periodo) => periodo.acumulado)).toEqual([100_000n, 100_000n, 100_000n]);
  });
});
