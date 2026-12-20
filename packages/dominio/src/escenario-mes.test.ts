import { describe, expect, it } from 'vitest';
import { centavos } from './dinero.js';
import { descuadreDelPresupuesto } from './invariante.js';
import {
  construirCobroDePrestamo,
  construirDeuda,
  construirGasto,
  construirIngreso,
  construirPagoDeDeuda,
  construirPrestamo,
  construirReversa,
  construirSaldoInicial,
  construirTransferencia,
  type MovimientoBorrador,
} from './movimientos.js';
import {
  asignarASobre,
  moverEntreSobres,
  presupuestoDeCobro,
  presupuestoDeDeuda,
  presupuestoDeGasto,
  presupuestoDeIngreso,
  presupuestoDePagoDeDeuda,
  presupuestoDePagoDeTarjeta,
  presupuestoDePrestamo,
  presupuestoDeSaldoInicial,
  revertirPresupuesto,
  type MovimientoPresupuestoBorrador,
} from './presupuesto.js';

const pesos = (cantidad: bigint) => centavos(cantidad * 100n);
const cuentasDeEfectivo = new Set(['debito', 'efectivo']);

interface Operacion {
  readonly nombre: string;
  readonly dinero: MovimientoBorrador[];
  readonly presupuesto: MovimientoPresupuestoBorrador[];
}

function mesCompleto(): Operacion[] {
  const gastoConTarjeta = {
    dinero: construirGasto({ cuentaOrigenId: 'tarjeta', cuentaGastosId: 'gastos', monto: pesos(800n) }),
    presupuesto: presupuestoDeGasto({ sobreId: 'comida', monto: pesos(800n), pagoDeTarjetaId: 'pago-tarjeta' }),
  };
  return [
    {
      nombre: 'saldo inicial con deuda previa de tarjeta',
      dinero: construirSaldoInicial({
        cuentaCapitalId: 'capital',
        saldos: [
          { cuentaId: 'debito', monto: pesos(2_000n) },
          { cuentaId: 'tarjeta', monto: pesos(-2_500n) },
        ],
      }),
      presupuesto: presupuestoDeSaldoInicial({ porRepartirId: 'pr', efectivoInicial: pesos(2_000n) }),
    },
    {
      nombre: 'cobro mi sueldo',
      dinero: construirIngreso({ fuenteIngresoId: 'sueldo', cuentaDestinoId: 'debito', monto: pesos(20_000n) }),
      presupuesto: presupuestoDeIngreso({ porRepartirId: 'pr', monto: pesos(20_000n) }),
    },
    {
      nombre: 'asigno a comida',
      dinero: [],
      presupuesto: asignarASobre({ porRepartirId: 'pr', sobreId: 'comida', monto: pesos(6_000n) }),
    },
    {
      nombre: 'aporto al ahorro de los gatitos',
      dinero: [],
      presupuesto: asignarASobre({ porRepartirId: 'pr', sobreId: 'gatitos', monto: pesos(1_000n) }),
    },
    {
      nombre: 'gasto con débito',
      dinero: construirGasto({ cuentaOrigenId: 'debito', cuentaGastosId: 'gastos', monto: pesos(450n) }),
      presupuesto: presupuestoDeGasto({ sobreId: 'comida', monto: pesos(450n), pagoDeTarjetaId: null }),
    },
    { nombre: 'gasto con tarjeta', ...gastoConTarjeta },
    {
      nombre: 'pago la tarjeta',
      dinero: construirTransferencia({ cuentaOrigenId: 'debito', cuentaDestinoId: 'tarjeta', monto: pesos(800n) }),
      presupuesto: presupuestoDePagoDeTarjeta({
        pagoDeTarjetaId: 'pago-tarjeta',
        monto: pesos(800n),
        disponibleEnElPago: pesos(800n),
        sobreDelFaltanteId: 'pr',
      }),
    },
    {
      nombre: 'retiro efectivo',
      dinero: construirTransferencia({ cuentaOrigenId: 'debito', cuentaDestinoId: 'efectivo', monto: pesos(500n) }),
      presupuesto: [],
    },
    {
      nombre: 'presto a Ana desde un sobre',
      dinero: construirPrestamo({ cuentaOrigenId: 'efectivo', cuentaPersonaId: 'ana', monto: pesos(300n) }),
      presupuesto: presupuestoDePrestamo({ sobreOrigenId: 'comida', monto: pesos(300n) }),
    },
    {
      nombre: 'Ana me paga',
      dinero: construirCobroDePrestamo({ cuentaPersonaId: 'ana', cuentaDestinoId: 'debito', monto: pesos(300n) }),
      presupuesto: presupuestoDeCobro({ porRepartirId: 'pr', monto: pesos(300n) }),
    },
    {
      nombre: 'Beto me presta',
      dinero: construirDeuda({ cuentaPersonaId: 'beto', cuentaDestinoId: 'debito', monto: pesos(1_000n) }),
      presupuesto: presupuestoDeDeuda({ porRepartirId: 'pr', monto: pesos(1_000n) }),
    },
    {
      nombre: 'le pago a Beto desde Por repartir',
      dinero: construirPagoDeDeuda({ cuentaOrigenId: 'debito', cuentaPersonaId: 'beto', monto: pesos(400n) }),
      presupuesto: presupuestoDePagoDeDeuda({ sobreOrigenId: 'pr', monto: pesos(400n) }),
    },
    {
      nombre: 'muevo de comida a salud',
      dinero: [],
      presupuesto: moverEntreSobres({ sobreOrigenId: 'comida', sobreDestinoId: 'salud', monto: pesos(200n) }),
    },
    {
      nombre: 'corrijo el gasto con tarjeta',
      dinero: construirReversa(gastoConTarjeta.dinero),
      presupuesto: revertirPresupuesto(gastoConTarjeta.presupuesto),
    },
  ];
}

describe('escenario de un mes completo', () => {
  const operaciones = mesCompleto();

  it.each(operaciones.map((_, indice) => [operaciones[indice]?.nombre ?? '', indice] as const))(
    'después de "%s", la suma de los sobres sigue igual al efectivo y débito',
    (_nombre, indice) => {
      const hastaAqui = operaciones.slice(0, indice + 1);
      expect(
        descuadreDelPresupuesto({
          movimientosDeDinero: hastaAqui.flatMap((operacion) => operacion.dinero),
          cuentasDeEfectivo,
          movimientosDePresupuesto: hastaAqui.flatMap((operacion) => operacion.presupuesto),
        }),
      ).toBe(0n);
    },
  );

  it('detecta un descuadre si un gasto se registra en dinero pero no en el presupuesto', () => {
    expect(
      descuadreDelPresupuesto({
        movimientosDeDinero: construirGasto({ cuentaOrigenId: 'debito', cuentaGastosId: 'gastos', monto: pesos(10n) }),
        cuentasDeEfectivo,
        movimientosDePresupuesto: [],
      }),
    ).toBe(pesos(10n));
  });
});
