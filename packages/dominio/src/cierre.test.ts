import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  cerrarPeriodo,
  type DecisionDeNegativo,
  type SobreAlCierre,
  sobresEnNegativoPorDecidir,
  vistaPreviaDelCierre,
} from './cierre.js';
import { centavos } from './dinero.js';
import { FaltaDecisionDeNegativo } from './errores.js';

const sobre = (sobreId: string, tipo: SobreAlCierre['tipo'], saldo: bigint): SobreAlCierre => ({
  sobreId,
  tipo,
  saldo: centavos(saldo),
});
const sinDecisiones = new Map<string, DecisionDeNegativo>();

describe('cerrarPeriodo', () => {
  it('el sobrante de un sobre de gasto regresa a Por repartir y el sobre queda en cero', () => {
    expect(
      cerrarPeriodo({ porRepartirId: 'pr', decisiones: sinDecisiones, sobres: [sobre('comida', 'gasto', 1_200n)] }),
    ).toEqual([
      { sobreId: 'comida', monto: -1_200n, clase: 'cierre' },
      { sobreId: 'pr', monto: 1_200n, clase: 'cierre' },
    ]);
  });

  it('no toca los sobres de ahorro, Por repartir ni Pago de tarjeta', () => {
    expect(
      cerrarPeriodo({
        porRepartirId: 'pr',
        decisiones: sinDecisiones,
        sobres: [sobre('gatitos', 'ahorro', 5_000n), sobre('pr', 'por_repartir', 900n), sobre('pago', 'pago_tarjeta', 800n)],
      }),
    ).toEqual([]);
  });

  it('no genera movimientos para un sobre de gasto que ya está en cero', () => {
    expect(cerrarPeriodo({ porRepartirId: 'pr', decisiones: sinDecisiones, sobres: [sobre('comida', 'gasto', 0n)] })).toEqual([]);
  });

  it('un negativo que decido cubrir se paga desde Por repartir y el sobre queda en cero', () => {
    expect(
      cerrarPeriodo({
        porRepartirId: 'pr',
        decisiones: new Map([['salud', 'cubrir_con_por_repartir']]),
        sobres: [sobre('salud', 'gasto', -700n)],
      }),
    ).toEqual([
      { sobreId: 'pr', monto: -700n, clase: 'cobertura' },
      { sobreId: 'salud', monto: 700n, clase: 'cobertura' },
    ]);
  });

  it('un negativo que decido pasar al siguiente periodo se queda como está', () => {
    expect(
      cerrarPeriodo({
        porRepartirId: 'pr',
        decisiones: new Map([['salud', 'pasar_al_siguiente_periodo']]),
        sobres: [sobre('salud', 'gasto', -700n)],
      }),
    ).toEqual([]);
  });

  it('un Pago de tarjeta en negativo que decido cubrir queda en cero con dinero de Por repartir', () => {
    expect(
      cerrarPeriodo({
        porRepartirId: 'pr',
        decisiones: new Map([['pago-nu', 'cubrir_con_por_repartir']]),
        sobres: [sobre('pago-nu', 'pago_tarjeta', -300n)],
      }),
    ).toEqual([
      { sobreId: 'pr', monto: -300n, clase: 'cobertura' },
      { sobreId: 'pago-nu', monto: 300n, clase: 'cobertura' },
    ]);
  });

  it('un ahorro en negativo que decido pasar al siguiente periodo se queda como está', () => {
    expect(
      cerrarPeriodo({
        porRepartirId: 'pr',
        decisiones: new Map([['gatitos', 'pasar_al_siguiente_periodo']]),
        sobres: [sobre('gatitos', 'ahorro', -200n)],
      }),
    ).toEqual([]);
  });

  it.each([
    ['un ahorro', sobre('gatitos', 'ahorro', -200n)],
    ['un Pago de tarjeta', sobre('pago-nu', 'pago_tarjeta', -300n)],
  ])('se niega a cerrar si %s en negativo no tiene decisión', (_nombre, negativo) => {
    expect(() => cerrarPeriodo({ porRepartirId: 'pr', decisiones: sinDecisiones, sobres: [negativo] })).toThrow(
      FaltaDecisionDeNegativo,
    );
  });

  it('se niega a cerrar si un sobre negativo no tiene decisión', () => {
    expect(() =>
      cerrarPeriodo({ porRepartirId: 'pr', decisiones: sinDecisiones, sobres: [sobre('salud', 'gasto', -700n)] }),
    ).toThrow(FaltaDecisionDeNegativo);
  });

  it('con cualquier combinación de saldos, el cierre suma cero y deja en cero los sobres de gasto que no se arrastran', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.bigInt({ min: -(10n ** 12n), max: 10n ** 12n }), fc.boolean()), { maxLength: 20 }),
        (casos) => {
          const sobres = casos.map(([saldo], indice) => sobre(`s${String(indice)}`, 'gasto', saldo));
          const decisiones = new Map<string, DecisionDeNegativo>(
            casos.map(([, cubrir], indice) => [`s${String(indice)}`, cubrir ? 'cubrir_con_por_repartir' : 'pasar_al_siguiente_periodo']),
          );
          const movimientos = cerrarPeriodo({ porRepartirId: 'pr', decisiones, sobres });
          const total = movimientos.reduce<bigint>((suma, movimiento) => suma + movimiento.monto, 0n);
          const quedaEnCero = sobres.every((actual) => {
            const despues =
              actual.saldo +
              movimientos
                .filter((movimiento) => movimiento.sobreId === actual.sobreId)
                .reduce<bigint>((suma, movimiento) => suma + movimiento.monto, 0n);
            const seArrastra = actual.saldo < 0n && decisiones.get(actual.sobreId) === 'pasar_al_siguiente_periodo';
            return seArrastra ? despues === actual.saldo : despues === 0n;
          });
          return total === 0n && quedaEnCero;
        },
      ),
    );
  });
});

describe('sobresEnNegativoPorDecidir', () => {
  it('lista los sobres de gasto, de ahorro y los Pagos de tarjeta en negativo', () => {
    expect(
      sobresEnNegativoPorDecidir([
        sobre('comida', 'gasto', -1n),
        sobre('salud', 'gasto', 10n),
        sobre('gatitos', 'ahorro', -5n),
        sobre('pago-nu', 'pago_tarjeta', -8n),
        sobre('viaje', 'ahorro', 4n),
        sobre('ocio', 'gasto', -3n),
      ]),
    ).toEqual(['comida', 'gatitos', 'pago-nu', 'ocio']);
  });

  it('no lista Por repartir aunque esté en negativo', () => {
    expect(sobresEnNegativoPorDecidir([sobre('pr', 'por_repartir', -100n)])).toEqual([]);
  });
});

describe('cerrarPeriodo: varios negativos sin decidir', () => {
  it('el error trae todos los sobres que faltan por decidir, no solo el primero', () => {
    try {
      cerrarPeriodo({
        porRepartirId: 'pr',
        decisiones: new Map(),
        sobres: [sobre('salud', 'gasto', -700n), sobre('gatitos', 'ahorro', -100n)],
      });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(FaltaDecisionDeNegativo);
      expect((error as FaltaDecisionDeNegativo).sobresIds).toEqual(['salud', 'gatitos']);
    }
  });
});

describe('vistaPreviaDelCierre', () => {
  it('suma los sobrantes de gasto a Por repartir y lista los negativos con su tipo', () => {
    expect(
      vistaPreviaDelCierre([
        sobre('pr', 'por_repartir', 1000n),
        sobre('comida', 'gasto', 300n),
        sobre('salud', 'gasto', -200n),
        sobre('gatitos', 'ahorro', 500n),
        sobre('pago', 'pago_tarjeta', -50n),
      ]),
    ).toEqual({
      sobrantes: [{ sobreId: 'comida', monto: 300n }],
      negativos: [
        { sobreId: 'salud', tipo: 'gasto', monto: -200n },
        { sobreId: 'pago', tipo: 'pago_tarjeta', monto: -50n },
      ],
      porRepartir: 1000n,
      porRepartirConSobrantes: 1300n,
    });
  });

  it('sin sobrantes ni negativos da listas vacías', () => {
    expect(vistaPreviaDelCierre([sobre('pr', 'por_repartir', 0n)])).toEqual({
      sobrantes: [],
      negativos: [],
      porRepartir: 0n,
      porRepartirConSobrantes: 0n,
    });
  });
});
