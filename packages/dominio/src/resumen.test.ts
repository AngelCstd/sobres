import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import {
  avisosDelInicio,
  dineroQueTienes,
  gastoDelPeriodo,
  type LineaDeTransaccion,
  movimientoReciente,
  type SobreParaAviso,
  situacionDelPeriodo,
  type TarjetaParaAviso,
} from './resumen.js';

const diciembre = { inicia: '2026-12-01', termina: '2026-12-31', cerrado: false };

describe('situacionDelPeriodo', () => {
  it('a mitad del periodo está en curso y cuenta los días hasta que termina', () => {
    expect(situacionDelPeriodo(diciembre, '2026-12-19')).toEqual({ estado: 'en_curso', diasQueQuedan: 12 });
  });

  it('el último día del periodo sigue en curso con cero días', () => {
    expect(situacionDelPeriodo(diciembre, '2026-12-31')).toEqual({ estado: 'en_curso', diasQueQuedan: 0 });
  });

  it('un periodo vencido sin cerrar está terminado con cero días', () => {
    expect(situacionDelPeriodo(diciembre, '2027-01-03')).toEqual({ estado: 'terminado', diasQueQuedan: 0 });
  });

  it('un periodo que aún no empieza está por empezar', () => {
    expect(situacionDelPeriodo(diciembre, '2026-11-29')).toEqual({ estado: 'por_empezar', diasQueQuedan: 32 });
  });

  it('un periodo cerrado está cerrado con cero días, aunque hoy caiga dentro', () => {
    expect(situacionDelPeriodo({ ...diciembre, cerrado: true }, '2026-12-19')).toEqual({ estado: 'cerrado', diasQueQuedan: 0 });
  });
});

describe('dineroQueTienes', () => {
  it('tienes resta la deuda de tarjetas al efectivo y débito, sin contar personas', () => {
    expect(
      dineroQueTienes([
        { tipo: 'efectivo', saldo: centavos(1_000_000n) },
        { tipo: 'efectivo', saldo: centavos(330_000n) },
        { tipo: 'tarjeta', saldo: centavos(-420_000n) },
        { tipo: 'persona', saldo: centavos(45_000n) },
      ]),
    ).toEqual({ efectivoYDebito: 1_330_000n, deudaDeTarjetas: 420_000n, tienes: 910_000n, enCuentasOcultas: 0n });
  });

  it('las cuentas ocultas no cuentan en tienes y se suman aparte en enCuentasOcultas', () => {
    expect(
      dineroQueTienes([
        { tipo: 'efectivo', saldo: centavos(1_000_000n) },
        { tipo: 'efectivo', saldo: centavos(5_000_000n), oculta: true },
        { tipo: 'tarjeta', saldo: centavos(-20_000n), oculta: true },
      ]),
    ).toEqual({ efectivoYDebito: 1_000_000n, deudaDeTarjetas: 0n, tienes: 1_000_000n, enCuentasOcultas: 4_980_000n });
  });

  it('tienes puede quedar negativo cuando debes más en tarjetas de lo que tienes', () => {
    expect(
      dineroQueTienes([
        { tipo: 'efectivo', saldo: centavos(100n) },
        { tipo: 'tarjeta', saldo: centavos(-500n) },
      ]).tienes,
    ).toBe(-400n);
  });
});

function sobre(nombre: string, asignado: bigint, disponible: bigint, tipo: 'gasto' | 'ahorro' = 'gasto'): SobreParaAviso {
  return { sobreId: nombre, nombre, tipo, asignado: centavos(asignado), disponible: centavos(disponible) };
}

function tarjeta(diasQueQuedan: number, debes: bigint, apartado: bigint): TarjetaParaAviso {
  return {
    cuentaId: 'azul',
    nombre: 'Azul',
    fechaLimite: '2026-12-23',
    diasQueQuedan,
    debes: centavos(debes),
    apartado: centavos(apartado),
  };
}

function avisosDe(datos: Partial<Parameters<typeof avisosDelInicio>[0]>) {
  return avisosDelInicio({ sobres: [], tarjetas: [], personas: [], ...datos });
}

describe('avisosDelInicio', () => {
  it('un sobre al 10% de lo asignado aparece como por acabarse', () => {
    expect(avisosDe({ sobres: [sobre('Súper', 300_000n, 30_000n)] })).toEqual([
      { tipo: 'sobre_por_acabarse', sobreId: 'Súper', nombre: 'Súper', disponible: 30_000n, asignado: 300_000n },
    ]);
  });

  it('un sobre al 11% no aparece como aviso', () => {
    expect(avisosDe({ sobres: [sobre('Súper', 300_000n, 33_000n)] })).toEqual([]);
  });

  it('un sobre en cero con algo asignado aparece como por acabarse', () => {
    expect(avisosDe({ sobres: [sobre('Súper', 300_000n, 0n)] })[0]?.tipo).toBe('sobre_por_acabarse');
  });

  it('un sobre sin nada asignado no aparece como por acabarse', () => {
    expect(avisosDe({ sobres: [sobre('Súper', 0n, 0n)] })).toEqual([]);
  });

  it('un sobre de ahorro nunca aparece como por acabarse ni en negativo', () => {
    expect(avisosDe({ sobres: [sobre('Gatitos', 100_000n, 0n, 'ahorro'), sobre('Viaje', 0n, -100n, 'ahorro')] })).toEqual([]);
  });

  it('un sobre en negativo va antes que cualquier otro aviso', () => {
    const avisos = avisosDe({
      sobres: [sobre('Súper', 300_000n, 12_000n), sobre('Comida', 200_000n, -15_000n)],
      tarjetas: [tarjeta(4, 420_000n, 380_000n)],
      personas: [{ cuentaId: 'sofi', nombre: 'Sofi', saldo: centavos(45_000n) }],
    });

    expect(avisos.map((aviso) => aviso.tipo)).toEqual(['sobre_en_negativo', 'pago_de_tarjeta', 'sobre_por_acabarse', 'te_deben']);
  });

  it('la tarjeta a 7 días con faltante aparece como aviso', () => {
    expect(avisosDe({ tarjetas: [tarjeta(7, 420_000n, 380_000n)] })).toEqual([
      { tipo: 'pago_de_tarjeta', ...tarjeta(7, 420_000n, 380_000n) },
    ]);
  });

  it('la tarjeta a 8 días no aparece como aviso todavía', () => {
    expect(avisosDe({ tarjetas: [tarjeta(8, 420_000n, 0n)] })).toEqual([]);
  });

  it('la tarjeta con la fecha límite vencida y faltante aparece como aviso', () => {
    expect(avisosDe({ tarjetas: [tarjeta(-2, 420_000n, 0n)] })).toHaveLength(1);
  });

  it('la tarjeta con todo apartado no aparece como aviso', () => {
    expect(avisosDe({ tarjetas: [tarjeta(3, 420_000n, 420_000n)] })).toEqual([]);
  });

  it('la tarjeta sin nada que pagar del corte no aparece como aviso', () => {
    expect(avisosDe({ tarjetas: [tarjeta(3, 0n, 0n)] })).toEqual([]);
  });

  it('una persona que te debe aparece como aviso y una a la que le debes no', () => {
    expect(
      avisosDe({
        personas: [
          { cuentaId: 'sofi', nombre: 'Sofi', saldo: centavos(45_000n) },
          { cuentaId: 'ian', nombre: 'Ian', saldo: centavos(-10_000n) },
        ],
      }),
    ).toEqual([{ tipo: 'te_deben', cuentaId: 'sofi', nombre: 'Sofi', monto: 45_000n }]);
  });

  it('quien te debe más aparece primero', () => {
    const avisos = avisosDe({
      personas: [
        { cuentaId: 'sofi', nombre: 'Sofi', saldo: centavos(45_000n) },
        { cuentaId: 'ana', nombre: 'Ana', saldo: centavos(90_000n) },
      ],
    });

    expect(avisos.map((aviso) => (aviso.tipo === 'te_deben' ? aviso.nombre : ''))).toEqual(['Ana', 'Sofi']);
  });

  it('sin pendientes la lista de avisos viene vacía', () => {
    expect(avisosDe({ sobres: [sobre('Súper', 300_000n, 200_000n)] })).toEqual([]);
  });
});

function linea(cuentaId: string, tipo: string, monto: bigint, extra: Partial<LineaDeTransaccion> = {}): LineaDeTransaccion {
  return { cuentaId, nombre: cuentaId, tipo, esSistema: false, color: null, icono: null, monto: centavos(monto), ...extra };
}

function reciente(clase: string, lineas: LineaDeTransaccion[]) {
  return movimientoReciente({ transaccionId: 't1', fecha: '2026-12-19', descripcion: 'Prueba', clase, lineas });
}

describe('movimientoReciente', () => {
  it('un gasto sale negativo, con su cuenta y su categoría', () => {
    const movimiento = reciente('gasto', [
      linea('bbva', 'efectivo', -120_000n),
      linea('despensa', 'gasto', 120_000n, { color: 'salvia', icono: '🥦' }),
    ]);

    expect(movimiento).toMatchObject({
      monto: -120_000n,
      cuenta: { id: 'bbva', nombre: 'bbva', tipo: 'efectivo' },
      categoria: { id: 'despensa', nombre: 'despensa', color: 'salvia', icono: '🥦' },
    });
  });

  it('un ingreso sale positivo y sin categoría', () => {
    expect(reciente('ingreso', [linea('sueldo', 'ingreso', -500_000n), linea('bbva', 'efectivo', 500_000n)])).toMatchObject({
      monto: 500_000n,
      categoria: null,
    });
  });

  it('una transferencia entre cuentas propias sale una vez, positiva y con la cuenta de origen', () => {
    expect(
      reciente('transferencia', [linea('bbva', 'efectivo', -30_000n), linea('cartera', 'efectivo', 30_000n)]),
    ).toMatchObject({ monto: 30_000n, cuenta: { id: 'bbva' } });
  });

  it('un pago dividido sale con el total y la categoría de la parte mayor', () => {
    expect(
      reciente('pago_dividido', [
        linea('azul', 'tarjeta', -120_000n),
        linea('comida', 'gasto', 65_000n),
        linea('despensa', 'gasto', 55_000n),
      ]),
    ).toMatchObject({ monto: -120_000n, categoria: { id: 'comida' } });
  });

  it('un gasto en la categoría de sistema Gastos sale sin categoría', () => {
    expect(
      reciente('gasto', [linea('bbva', 'efectivo', -900n), linea('gastos', 'gasto', 900n, { esSistema: true })]).categoria,
    ).toBeNull();
  });

  it('un préstamo a una persona sale negativo y sin categoría', () => {
    expect(reciente('prestamo', [linea('bbva', 'efectivo', -45_000n), linea('sofi', 'persona', 45_000n)])).toMatchObject({
      monto: -45_000n,
      categoria: null,
    });
  });
});

describe('gastoDelPeriodo', () => {
  const sobres = [
    { id: 'super', nombre: 'Súper', tipo: 'gasto' },
    { id: 'gatitos', nombre: 'Gatitos', tipo: 'ahorro' },
    { id: 'pago-azul', nombre: 'Pago de Azul', tipo: 'pago_tarjeta' },
    { id: 'vacio', nombre: 'Vacío', tipo: 'gasto' },
  ];

  it('gastaste suma lo gastado en sobres de gasto y de ahorro del periodo, mayor primero', () => {
    const resumen = gastoDelPeriodo({
      periodoId: 'dic',
      sobres,
      categorias: [],
      lineas: [
        { sobreId: 'super', periodoId: 'dic', clase: 'gasto', monto: centavos(-288_000n) },
        { sobreId: 'gatitos', periodoId: 'dic', clase: 'gasto', monto: centavos(-50_000n) },
        { sobreId: 'super', periodoId: 'nov', clase: 'gasto', monto: centavos(-999n) },
      ],
    });

    expect(resumen.gastaste).toBe(338_000n);
    expect(resumen.porSobre).toEqual([
      { sobreId: 'super', nombre: 'Súper', gastado: 288_000n },
      { sobreId: 'gatitos', nombre: 'Gatitos', gastado: 50_000n },
    ]);
  });

  it('gastaste no cuenta préstamos, asignaciones ni el Pago de tarjeta', () => {
    const resumen = gastoDelPeriodo({
      periodoId: 'dic',
      sobres,
      categorias: [],
      lineas: [
        { sobreId: 'super', periodoId: 'dic', clase: 'prestamo', monto: centavos(-45_000n) },
        { sobreId: 'super', periodoId: 'dic', clase: 'asignacion', monto: centavos(300_000n) },
        { sobreId: 'pago-azul', periodoId: 'dic', clase: 'gasto', monto: centavos(-10_000n) },
      ],
    });

    expect(resumen.gastaste).toBe(0n);
    expect(resumen.porSobre).toEqual([]);
  });

  it('una devolución resta de gastaste', () => {
    const resumen = gastoDelPeriodo({
      periodoId: 'dic',
      sobres,
      categorias: [],
      lineas: [
        { sobreId: 'super', periodoId: 'dic', clase: 'gasto', monto: centavos(-100_000n) },
        { sobreId: 'super', periodoId: 'dic', clase: 'gasto', monto: centavos(30_000n) },
      ],
    });

    expect(resumen.gastaste).toBe(70_000n);
  });

  it('por categoría quita las que van en cero y llama Sin categoría a la de sistema', () => {
    const resumen = gastoDelPeriodo({
      periodoId: 'dic',
      sobres,
      lineas: [],
      categorias: [
        { id: 'gastos', nombre: 'Gastos', sinCategoria: true, color: null, icono: null, gastado: centavos(12_000n) },
        { id: 'despensa', nombre: 'Despensa', sinCategoria: false, color: 'salvia', icono: '🥦', gastado: centavos(386_000n) },
        { id: 'cafe', nombre: 'Café', sinCategoria: false, color: null, icono: null, gastado: centavos(0n) },
      ],
    });

    expect(resumen.porCategoria).toEqual([
      { categoriaId: 'despensa', nombre: 'Despensa', color: 'salvia', icono: '🥦', gastado: 386_000n },
      { categoriaId: null, nombre: 'Sin categoría', color: null, icono: null, gastado: 12_000n },
    ]);
  });
});
