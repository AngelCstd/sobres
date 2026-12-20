import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import {
  alcanceDelHistorial,
  detalleDeTransaccion,
  filaDelHistorial,
  type GrupoDeSobresDelHistorial,
  LETRAS_CON_ACENTO,
  LETRAS_SIN_ACENTO,
  partesDeLaTransaccion,
  textoParaBuscar,
  type TransaccionDelHistorial,
} from './historial.js';

const SIN_PERSPECTIVA = { cuentaId: null, sobreId: null };

function gastoConTarjeta(): TransaccionDelHistorial {
  return {
    origen: 'transaccion',
    id: 'tx-1',
    fecha: '2025-06-20',
    descripcion: 'Súper',
    notas: null,
    clase: 'gasto',
    periodoId: 'junio',
    deshecha: false,
    deshechaEn: null,
    revierteId: null,
    relacionadaId: null,
    corrigeId: null,
    corregidaPorId: null,
    cuentas: [
      {
        cuentaId: 'bbva',
        nombre: 'BBVA',
        tipo: 'tarjeta',
        esSistema: false,
        color: null,
        icono: null,
        monto: centavos(-50000n),
        notas: null,
        parte: null,
      },
      {
        cuentaId: 'despensa',
        nombre: 'Despensa',
        tipo: 'gasto',
        esSistema: false,
        color: 'salvia',
        icono: '🛒',
        monto: centavos(50000n),
        notas: null,
        parte: 0,
      },
    ],
    sobres: [
      { sobreId: 'super', nombre: 'Súper', tipo: 'gasto', monto: centavos(-50000n), parte: 0 },
      { sobreId: 'pago-bbva', nombre: 'Pago de BBVA', tipo: 'pago_tarjeta', monto: centavos(50000n), parte: null },
    ],
  };
}

function asignacion(): GrupoDeSobresDelHistorial {
  return {
    origen: 'sobres',
    id: 'grupo-1',
    fecha: '2025-06-16',
    clase: 'asignacion',
    periodoId: 'junio',
    deshecha: false,
    deshechaEn: null,
    sobres: [
      { sobreId: 'pr', nombre: 'Por repartir', tipo: 'por_repartir', monto: centavos(-300000n), parte: null },
      { sobreId: 'super', nombre: 'Súper', tipo: 'gasto', monto: centavos(300000n), parte: null },
    ],
  };
}

describe('textoParaBuscar', () => {
  it('quita acentos, diéresis y la tilde de la ñ, y pasa todo a minúsculas', () => {
    expect(textoParaBuscar('CAFÉ con Pingüino y Ñoño')).toBe('cafe con pinguino y nono');
  });

  it('deja igual los emojis y lo que no tiene acento', () => {
    expect(textoParaBuscar('Gatitos 🐱 2025')).toBe('gatitos 🐱 2025');
  });

  it('las dos listas de letras tienen el mismo largo para que la base pliegue igual que el dominio', () => {
    expect(LETRAS_CON_ACENTO.length).toBe(LETRAS_SIN_ACENTO.length);
  });
});

describe('alcanceDelHistorial', () => {
  it('sin tipo incluye transacciones de todas las clases y movimientos entre sobres', () => {
    expect(alcanceDelHistorial(null, { cuentaId: null })).toEqual({ clases: null, conTransacciones: true, conSobres: true });
  });

  it('el tipo gasto incluye pagos divididos y devoluciones, y no los movimientos entre sobres', () => {
    expect(alcanceDelHistorial('gasto', { cuentaId: null })).toEqual({
      clases: ['gasto', 'pago_dividido', 'devolucion'],
      conTransacciones: true,
      conSobres: false,
    });
  });

  it('el tipo préstamo junta prestar, cobrar, pedir prestado y pagar deuda', () => {
    expect(alcanceDelHistorial('prestamo', { cuentaId: null }).clases).toEqual(['prestamo', 'cobro', 'deuda', 'pago_deuda']);
  });

  it('el tipo sobres da solo movimientos entre sobres', () => {
    expect(alcanceDelHistorial('sobres', { cuentaId: null })).toEqual({ clases: null, conTransacciones: false, conSobres: true });
  });

  it('al filtrar por cuenta deja fuera los movimientos entre sobres porque no tocan cuentas', () => {
    expect(alcanceDelHistorial(null, { cuentaId: 'bbva' }).conSobres).toBe(false);
    expect(alcanceDelHistorial('sobres', { cuentaId: 'bbva' }).conSobres).toBe(false);
  });
});

describe('filaDelHistorial', () => {
  it('un gasto con tarjeta muestra la tarjeta, la categoría y el sobre, sin el Pago de tarjeta', () => {
    expect(filaDelHistorial(gastoConTarjeta(), SIN_PERSPECTIVA)).toEqual({
      origen: 'transaccion',
      id: 'tx-1',
      fecha: '2025-06-20',
      descripcion: 'Súper',
      notas: null,
      clase: 'gasto',
      monto: -50000n,
      cuenta: { id: 'bbva', nombre: 'BBVA', tipo: 'tarjeta' },
      categoria: { id: 'despensa', nombre: 'Despensa', color: 'salvia', icono: '🛒' },
      sobres: [{ id: 'super', nombre: 'Súper' }],
      deshecha: false,
      corrigeId: null,
      corregidaPorId: null,
    });
  });

  it('visto desde un sobre, el monto es lo que se movió en ese sobre', () => {
    expect(filaDelHistorial(gastoConTarjeta(), { cuentaId: null, sobreId: 'pago-bbva' }).monto).toBe(50000n);
  });

  it('visto desde una cuenta, el monto es lo que se movió en esa cuenta', () => {
    expect(filaDelHistorial(gastoConTarjeta(), { cuentaId: 'despensa', sobreId: null }).monto).toBe(50000n);
  });

  it('un sobre que aparece en varias partes se lista una sola vez', () => {
    const entrada = gastoConTarjeta();
    const repetido = {
      ...entrada,
      sobres: [...entrada.sobres, { sobreId: 'super', nombre: 'Súper', tipo: 'gasto', monto: centavos(-1n), parte: 1 }],
    };

    expect(filaDelHistorial(repetido, SIN_PERSPECTIVA)).toMatchObject({ sobres: [{ id: 'super', nombre: 'Súper' }] });
  });

  it('una corrección dice a quién corrige y el original dice quién lo corrigió', () => {
    const correccion = filaDelHistorial({ ...gastoConTarjeta(), id: 'tx-3', corrigeId: 'tx-1' }, SIN_PERSPECTIVA);
    const original = filaDelHistorial({ ...gastoConTarjeta(), deshecha: true, corregidaPorId: 'tx-3' }, SIN_PERSPECTIVA);
    expect(correccion).toMatchObject({ corrigeId: 'tx-1', corregidaPorId: null });
    expect(original).toMatchObject({ deshecha: true, corrigeId: null, corregidaPorId: 'tx-3' });
  });

  it('una asignación dice de qué sobre salió, a cuál llegó y el monto en positivo', () => {
    expect(filaDelHistorial(asignacion(), SIN_PERSPECTIVA)).toEqual({
      origen: 'sobres',
      id: 'grupo-1',
      fecha: '2025-06-16',
      clase: 'asignacion',
      monto: 300000n,
      desde: { id: 'pr', nombre: 'Por repartir' },
      hacia: { id: 'super', nombre: 'Súper' },
      deshecha: false,
    });
  });

  it('una asignación deshecha sale marcada como deshecha en la lista', () => {
    expect(filaDelHistorial({ ...asignacion(), deshecha: true, deshechaEn: '2025-06-17' }, SIN_PERSPECTIVA)).toMatchObject({
      origen: 'sobres',
      deshecha: true,
    });
  });

  it('una asignación vista desde Por repartir sale en negativo', () => {
    expect(filaDelHistorial(asignacion(), { cuentaId: null, sobreId: 'pr' }).monto).toBe(-300000n);
  });
});

function cenaConIan(): TransaccionDelHistorial {
  const base = gastoConTarjeta();
  return {
    ...base,
    clase: 'pago_dividido',
    cuentas: [
      {
        cuentaId: 'debito',
        nombre: 'Débito',
        tipo: 'efectivo',
        esSistema: false,
        color: null,
        icono: null,
        monto: centavos(-50000n),
        notas: null,
        parte: null,
      },
      {
        cuentaId: 'ian',
        nombre: 'Ian',
        tipo: 'persona',
        esSistema: false,
        color: null,
        icono: '🧑',
        monto: centavos(25000n),
        notas: 'Su mitad',
        parte: 1,
      },
      {
        cuentaId: 'restaurantes',
        nombre: 'Restaurantes',
        tipo: 'gasto',
        esSistema: false,
        color: 'durazno',
        icono: '🍝',
        monto: centavos(25000n),
        notas: null,
        parte: 0,
      },
    ],
    sobres: [
      { sobreId: 'gustos', nombre: 'Gustos', tipo: 'gasto', monto: centavos(-25000n), parte: 1 },
      { sobreId: 'comida', nombre: 'Comida', tipo: 'gasto', monto: centavos(-25000n), parte: 0 },
    ],
  };
}

describe('partesDeLaTransaccion', () => {
  it('empareja cada categoría o persona con su sobre por número de parte, aunque tengan el mismo monto', () => {
    expect(partesDeLaTransaccion(cenaConIan())).toEqual([
      {
        parte: 0,
        cuenta: { id: 'restaurantes', nombre: 'Restaurantes', tipo: 'gasto', color: 'durazno', icono: '🍝' },
        sobre: { id: 'comida', nombre: 'Comida' },
        monto: 25000n,
        notas: null,
      },
      {
        parte: 1,
        cuenta: { id: 'ian', nombre: 'Ian', tipo: 'persona', color: null, icono: '🧑' },
        sobre: { id: 'gustos', nombre: 'Gustos' },
        monto: 25000n,
        notas: 'Su mitad',
      },
    ]);
  });

  it('deja fuera la cuenta que pagó y el Pago de tarjeta porque no son partes', () => {
    expect(partesDeLaTransaccion(gastoConTarjeta()).map((parte) => parte.cuenta.id)).toEqual(['despensa']);
  });

  it('una transacción sin partes marcadas, como las guardadas antes de este cambio, no da partes', () => {
    const vieja = gastoConTarjeta();
    const sinMarcas = {
      ...vieja,
      cuentas: vieja.cuentas.map((linea) => ({ ...linea, parte: null })),
      sobres: vieja.sobres.map((linea) => ({ ...linea, parte: null })),
    };
    expect(partesDeLaTransaccion(sinMarcas)).toEqual([]);
  });

  it('una parte sin línea de sobre sale con sobre en null', () => {
    const entrada = { ...cenaConIan(), sobres: [] };
    expect(partesDeLaTransaccion(entrada).map((parte) => parte.sobre)).toEqual([null, null]);
  });
});

describe('detalleDeTransaccion', () => {
  it('agrega las partes a la transacción sin cambiar lo demás', () => {
    const entrada = { ...cenaConIan(), deshecha: true, deshechaEn: '2025-06-22' };
    const detalle = detalleDeTransaccion(entrada);
    expect(detalle).toMatchObject({ id: 'tx-1', deshecha: true, deshechaEn: '2025-06-22', cuentas: entrada.cuentas });
    expect(detalle.partes).toHaveLength(2);
  });
});
