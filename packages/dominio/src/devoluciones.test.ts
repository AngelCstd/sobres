import { describe, expect, it } from 'vitest';
import { type Centavos, centavos } from './dinero.js';
import { construirDevolucion, exigirQueQuedePorDevolver, type LoYaDevuelto, presupuestoDeDevolucion } from './devoluciones.js';
import { DevolucionExcedeLoGastado, MismaCuenta, MontoNoPositivo } from './errores.js';

const pesos = (cantidad: bigint): Centavos => centavos(cantidad * 100n);

const compraEnLiverpool: LoYaDevuelto = {
  movimientos: [
    { cuentaId: 'tarjeta', monto: pesos(-1_000n) },
    { cuentaId: 'ropa', monto: pesos(700n) },
    { cuentaId: 'casa', monto: pesos(300n) },
  ],
  movimientosPresupuesto: [
    { sobreId: 'vestir', monto: pesos(-700n), clase: 'gasto' },
    { sobreId: 'hogar', monto: pesos(-300n), clase: 'gasto' },
    { sobreId: 'pago-tarjeta', monto: pesos(1_000n), clase: 'tarjeta' },
  ],
};

const nada: LoYaDevuelto = { movimientos: [], movimientosPresupuesto: [] };

describe('devolución', () => {
  it('en dinero, la categoría baja y la cuenta que pagó recibe el monto', () => {
    expect(construirDevolucion({ categoriaId: 'ropa', cuentaQuePagoId: 'tarjeta', monto: pesos(300n) })).toEqual([
      { cuentaId: 'ropa', monto: -30_000n },
      { cuentaId: 'tarjeta', monto: 30_000n },
    ]);
  });

  it('con débito, el dinero regresa al sobre del que salió', () => {
    expect(presupuestoDeDevolucion({ sobreId: 'vestir', monto: pesos(300n), pagoDeTarjetaId: null })).toEqual([
      { sobreId: 'vestir', monto: 30_000n, clase: 'gasto' },
    ]);
  });

  it('con tarjeta, el sobre recupera el monto y el Pago de tarjeta baja lo mismo', () => {
    expect(presupuestoDeDevolucion({ sobreId: 'vestir', monto: pesos(300n), pagoDeTarjetaId: 'pago-tarjeta' })).toEqual([
      { sobreId: 'vestir', monto: 30_000n, clase: 'gasto' },
      { sobreId: 'pago-tarjeta', monto: -30_000n, clase: 'tarjeta' },
    ]);
  });

  it('acepta devolver hasta todo lo que salió de ese sobre y esa categoría', () => {
    expect(() => { exigirQueQuedePorDevolver({ original: compraEnLiverpool, devuelto: nada, sobreId: 'vestir', categoriaId: 'ropa', monto: pesos(700n) }); },
    ).not.toThrow();
  });

  it('rechaza devolver más de lo que salió del sobre', () => {
    expect(() => { exigirQueQuedePorDevolver({ original: compraEnLiverpool, devuelto: nada, sobreId: 'hogar', categoriaId: 'ropa', monto: pesos(400n) }); },
    ).toThrow(DevolucionExcedeLoGastado);
  });

  it('rechaza devolver más de lo que se gastó en la categoría', () => {
    expect(() => { exigirQueQuedePorDevolver({ original: compraEnLiverpool, devuelto: nada, sobreId: 'vestir', categoriaId: 'casa', monto: pesos(400n) }); },
    ).toThrow(DevolucionExcedeLoGastado);
  });

  it('lo ya devuelto se descuenta de lo que queda por devolver', () => {
    const devuelto: LoYaDevuelto = {
      movimientos: construirDevolucion({ categoriaId: 'ropa', cuentaQuePagoId: 'tarjeta', monto: pesos(500n) }),
      movimientosPresupuesto: presupuestoDeDevolucion({ sobreId: 'vestir', monto: pesos(500n), pagoDeTarjetaId: 'pago-tarjeta' }),
    };
    expect(() => { exigirQueQuedePorDevolver({ original: compraEnLiverpool, devuelto, sobreId: 'vestir', categoriaId: 'ropa', monto: pesos(200n) }); },
    ).not.toThrow();
    expect(() => { exigirQueQuedePorDevolver({ original: compraEnLiverpool, devuelto, sobreId: 'vestir', categoriaId: 'ropa', monto: centavos(20_001n) }); },
    ).toThrow(DevolucionExcedeLoGastado);
  });

  it('un préstamo dentro del pago no cuenta como gasto que se pueda devolver', () => {
    const conPrestamo: LoYaDevuelto = {
      movimientos: [
        { cuentaId: 'debito', monto: pesos(-500n) },
        { cuentaId: 'ana', monto: pesos(500n) },
      ],
      movimientosPresupuesto: [{ sobreId: 'comida', monto: pesos(-500n), clase: 'prestamo' }],
    };
    expect(() => { exigirQueQuedePorDevolver({ original: conPrestamo, devuelto: nada, sobreId: 'comida', categoriaId: 'ana', monto: pesos(100n) }); },
    ).toThrow(DevolucionExcedeLoGastado);
  });

  it.each([
    ['monto en cero', () => construirDevolucion({ categoriaId: 'ropa', cuentaQuePagoId: 'tarjeta', monto: centavos(0n) }), MontoNoPositivo],
    ['monto negativo al sobre', () => presupuestoDeDevolucion({ sobreId: 'vestir', monto: centavos(-1n), pagoDeTarjetaId: null }), MontoNoPositivo],
    ['la misma cuenta en los dos lados', () => construirDevolucion({ categoriaId: 'ropa', cuentaQuePagoId: 'ropa', monto: pesos(1n) }), MismaCuenta],
  ])('rechaza %s', (_caso, construir, error) => {
    expect(construir).toThrow(error);
  });
});
