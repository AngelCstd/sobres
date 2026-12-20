import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { descuadreTotal, enviar, montarApp, saldoDeSobre } from './pruebas/escenario-http.js';

const monto = fc.integer({ min: 1, max: 500_000 }).map(String);
const cuentaQuePaga = fc.constantFrom('debito', 'tarjeta');
const sobreDeGasto = fc.constantFrom('comida', 'gatitos');
const comun = { fecha: '2025-06-20', descripcion: 'Aleatorio' };

const parte = fc.oneof(
  fc.record({ tipo: fc.constant('gasto'), montoCentavos: monto, sobreId: sobreDeGasto }),
  fc.record({ tipo: fc.constant('prestamo'), montoCentavos: monto, sobreId: sobreDeGasto, cuentaPersonaId: fc.constant('ana') }),
);

const operacion = fc.oneof(
  monto.map((montoCentavos) => ({ ruta: '/ingresos', cuerpo: { ...comun, fuenteId: 'sueldo', cuentaDestinoId: 'debito', montoCentavos } })),
  fc.record({ sobreId: sobreDeGasto, montoCentavos: monto }).map((datos) => ({
    ruta: '/asignaciones',
    cuerpo: { ...datos, fecha: comun.fecha },
  })),
  fc.record({ cuentaOrigenId: cuentaQuePaga, sobreId: sobreDeGasto, montoCentavos: monto }).map((datos) => ({
    ruta: '/gastos',
    cuerpo: { ...comun, ...datos },
  })),
  fc.record({ cuentaOrigenId: cuentaQuePaga, partes: fc.array(parte, { minLength: 1, maxLength: 3 }) }).map((datos) => ({
    ruta: '/pagos',
    cuerpo: {
      ...comun,
      ...datos,
      montoCentavos: String(datos.partes.reduce((suma, una) => suma + BigInt(una.montoCentavos), 0n)),
    },
  })),
  fc.record({ cuentaOrigenId: cuentaQuePaga, sobreOrigenId: sobreDeGasto, montoCentavos: monto }).map((datos) => ({
    ruta: '/prestamos',
    cuerpo: { ...comun, ...datos, cuentaPersonaId: 'ana' },
  })),
  monto.map((montoCentavos) => ({
    ruta: '/transferencias',
    cuerpo: { ...comun, cuentaOrigenId: 'debito', cuentaDestinoId: 'efectivo', montoCentavos },
  })),
  fc.nat({ max: 20 }).map((indice) => ({ ruta: 'reversa', cuerpo: { indice } })),
);

describe('propiedades del presupuesto vía HTTP', () => {
  it('cualquier secuencia de operaciones deja los sobres cuadrados con el efectivo, y al cerrar Comida queda en cero', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(operacion, { minLength: 1, maxLength: 15 }), async (operaciones) => {
        const { app, memoria } = montarApp();
        for (const { ruta, cuerpo } of operaciones) {
          if (ruta === 'reversa') {
            const indice = 'indice' in cuerpo ? cuerpo.indice : 0;
            const objetivo = memoria.guardadas[indice % Math.max(memoria.guardadas.length, 1)];
            if (objetivo !== undefined) {
              await enviar(app, `/transacciones/${objetivo.transaccionId}/reversa`, { fecha: comun.fecha });
            }
          } else {
            await enviar(app, ruta, cuerpo);
          }
          expect(descuadreTotal(memoria)).toBe(0n);
        }
        const cierre = await enviar(app, '/periodos/junio/cierre', {
          decisiones: { comida: 'cubrir_con_por_repartir', gatitos: 'cubrir_con_por_repartir' },
        });

        expect(cierre.status).toBe(200);
        expect(saldoDeSobre(memoria, 'comida')).toBe(0n);
        expect(descuadreTotal(memoria)).toBe(0n);
      }),
      { numRuns: 40 },
    );
  });
});
