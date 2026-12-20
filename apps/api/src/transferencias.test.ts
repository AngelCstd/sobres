import { describe, expect, it } from 'vitest';
import { ANGEL, type AppDePrueba, descuadreTotal, enviar, montarApp, saldoDeCuenta, saldoDeSobre, texto } from './pruebas/escenario-http.js';
import type { RepositoriosEnMemoria } from './repositorios/memoria/index.js';

const transferenciaValida = {
  cuentaOrigenId: 'debito',
  cuentaDestinoId: 'efectivo',
  montoCentavos: '100000',
  fecha: '2025-06-20',
  descripcion: 'Retiro del cajero',
};

const gastoConTarjeta = (montoCentavos: string) => ({
  cuentaOrigenId: 'tarjeta',
  sobreId: 'comida',
  montoCentavos,
  fecha: '2025-06-18',
  descripcion: 'Súper',
});

async function crearTarjetaNu(app: AppDePrueba, memoria: RepositoriosEnMemoria): Promise<{ nuId: string; pagoNuId: string }> {
  const nuId = texto(await enviar(app, '/cuentas', { nombre: 'Nu', tipo: 'tarjeta' }), 'id');
  const pagoNu = await memoria.repos.sobres.buscarPagoDeTarjeta(ANGEL, nuId);
  if (pagoNu === null) {
    throw new Error('La tarjeta Nu no tiene Pago de tarjeta');
  }
  return { nuId, pagoNuId: pagoNu.id };
}

describe('POST /transferencias', () => {
  it('entre débito y efectivo mueve el dinero y no toca ningún sobre', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/transferencias', transferenciaValida);

    expect(respuesta.status).toBe(201);
    expect(memoria.guardadas[0]).toMatchObject({
      clase: 'transferencia',
      movimientos: [
        { cuentaId: 'debito', monto: -100_000n },
        { cuentaId: 'efectivo', monto: 100_000n },
      ],
      movimientosPresupuesto: [],
    });
  });

  it('pagar la tarjeta sin nada apartado en su Pago saca todo de Por repartir y el Pago no queda en negativo', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/transferencias', { ...transferenciaValida, cuentaDestinoId: 'tarjeta' });

    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(-100_000n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('pagar la tarjeta por más de lo apartado saca el faltante del sobre que elijo', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/gastos', gastoConTarjeta('60000'));
    await enviar(app, '/transferencias', { ...transferenciaValida, cuentaDestinoId: 'tarjeta', sobreDelFaltanteId: 'gatitos' });

    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(saldoDeSobre(memoria, 'gatitos')).toBe(-40_000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(0n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('sacar efectivo con la tarjeta entra a Por repartir y la tarjeta queda debiendo', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/transferencias', { ...transferenciaValida, cuentaOrigenId: 'tarjeta' });

    expect(saldoDeCuenta(memoria, 'tarjeta')).toBe(-100_000n);
    expect(saldoDeCuenta(memoria, 'efectivo')).toBe(100_000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(100_000n);
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('pagar una tarjeta con otra pasa la deuda y lo apartado a la tarjeta que pagó', async () => {
    const { app, memoria } = montarApp();
    const { nuId, pagoNuId } = await crearTarjetaNu(app, memoria);
    await enviar(app, '/gastos', gastoConTarjeta('100000'));
    await enviar(app, '/transferencias', { ...transferenciaValida, cuentaOrigenId: nuId, cuentaDestinoId: 'tarjeta' });

    expect(saldoDeCuenta(memoria, 'tarjeta')).toBe(0n);
    expect(saldoDeCuenta(memoria, nuId)).toBe(-100_000n);
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(saldoDeSobre(memoria, pagoNuId)).toBe(100_000n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('gastar con tarjeta y luego pagarla deja el Pago de tarjeta en cero y todo cuadrado', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/gastos', {
      cuentaOrigenId: 'tarjeta',
      sobreId: 'comida',
      montoCentavos: '100000',
      fecha: '2025-06-18',
      descripcion: 'Súper',
    });
    await enviar(app, '/transferencias', { ...transferenciaValida, cuentaDestinoId: 'tarjeta' });

    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it.each([
    ['desde una persona', { cuentaOrigenId: 'ana' }, 422, 'TRANSFERENCIA_NO_PERMITIDA'],
    ['hacia una categoría de gasto', { cuentaDestinoId: 'gastos' }, 422, 'TRANSFERENCIA_NO_PERMITIDA'],
    [
      'a la tarjeta con el faltante desde otro Pago de tarjeta',
      { cuentaDestinoId: 'tarjeta', sobreDelFaltanteId: 'pago-tarjeta' },
      422,
      'SOBRE_NO_PUEDE_DAR_DINERO',
    ],
    ['hacia una persona', { cuentaDestinoId: 'ana' }, 422, 'TRANSFERENCIA_NO_PERMITIDA'],
    ['a la misma cuenta', { cuentaDestinoId: 'debito' }, 422, 'MISMA_CUENTA'],
    ['una fecha sin periodo', { fecha: '2025-01-10' }, 422, 'SIN_PERIODO_PARA_LA_FECHA'],
  ])('rechaza transferir %s sin guardar nada', async (_caso, cambio, estado, codigo) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/transferencias', { ...transferenciaValida, ...cambio });

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.guardadas).toHaveLength(0);
  });

  it('con la misma clave de idempotencia no se registra dos veces', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/transferencias', transferenciaValida, 'cajero-1');
    await enviar(app, '/transferencias', transferenciaValida, 'cajero-1');

    expect(memoria.guardadas).toHaveLength(1);
  });
});
