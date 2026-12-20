import { descuadreDelPresupuesto } from '@presupuestos/dominio';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { crearApp } from './app.js';
import { ANGEL, type AppDePrueba, enviar, montarApp } from './pruebas/escenario-http.js';

const gastoValido = {
  cuentaOrigenId: 'debito',
  sobreId: 'comida',
  montoCentavos: '25000',
  fecha: '2025-06-20',
  descripcion: 'Súper',
};

function enviarGasto(app: AppDePrueba, cuerpo: object, clave?: string) {
  return enviar(app, '/gastos', cuerpo, clave);
}

describe('POST /gastos', () => {
  it('un gasto con débito guarda la transacción de dinero y resta del sobre', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviarGasto(app, gastoValido);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({ transaccionId: 'tx-1', periodoId: 'junio', capturaTardia: false });
    expect(memoria.guardadas[0]).toMatchObject({
      usuarioId: ANGEL,
      periodoId: 'junio',
      clase: 'gasto',
      movimientos: [
        { cuentaId: 'debito', monto: -25_000n },
        { cuentaId: 'gastos', monto: 25_000n },
      ],
      movimientosPresupuesto: [{ sobreId: 'comida', monto: -25_000n, clase: 'gasto' }],
    });
  });

  it('un gasto con tarjeta aparta el mismo monto en el Pago de esa tarjeta', async () => {
    const { app, memoria } = montarApp();
    await enviarGasto(app, { ...gastoValido, cuentaOrigenId: 'tarjeta' });

    expect(memoria.guardadas[0]?.movimientosPresupuesto).toEqual([
      { sobreId: 'comida', monto: -25_000n, clase: 'gasto', parte: 0 },
      { sobreId: 'pago-tarjeta', monto: 25_000n, clase: 'tarjeta' },
    ]);
  });

  it('lo guardado mantiene el presupuesto cuadrado contra el efectivo y débito', async () => {
    const { app, memoria } = montarApp();
    await enviarGasto(app, gastoValido);
    const [guardada] = memoria.guardadas;

    expect(
      descuadreDelPresupuesto({
        movimientosDeDinero: guardada?.movimientos ?? [],
        cuentasDeEfectivo: new Set(['debito']),
        movimientosDePresupuesto: guardada?.movimientosPresupuesto ?? [],
      }),
    ).toBe(0n);
  });

  it('con la misma clave de idempotencia, el segundo envío devuelve el mismo gasto y no lo duplica', async () => {
    const { app, memoria } = montarApp();
    const primera = await enviarGasto(app, gastoValido, 'clave-1');
    const segunda = await enviarGasto(app, gastoValido, 'clave-1');

    expect(segunda.body).toEqual(primera.body);
    expect(memoria.guardadas).toHaveLength(1);
  });

  it('sin sesión responde 401 y no guarda nada', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await request(app).post('/gastos').send(gastoValido);

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toMatchObject({ codigo: 'NO_AUTENTICADO' });
    expect(memoria.guardadas).toHaveLength(0);
  });

  it.each([
    ['monto con decimales', { montoCentavos: '250.00' }, 'montoCentavos'],
    ['monto como número', { montoCentavos: 25000 }, 'montoCentavos'],
    ['descripción vacía', { descripcion: '   ' }, 'descripcion'],
    ['sin sobre', { sobreId: '' }, 'sobreId'],
  ])('rechaza datos inválidos (%s) con 400 y dice qué campo', async (_caso, cambio, campo) => {
    const { app } = montarApp();
    const respuesta = await enviarGasto(app, { ...gastoValido, ...cambio });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ codigo: 'DATOS_INVALIDOS', campos: [campo] });
  });

  it.each([
    ['cuenta de otro usuario', { cuentaOrigenId: 'debito-ajeno' }, 404, 'CUENTA_NO_ENCONTRADA'],
    ['sobre que no existe', { sobreId: 'nada' }, 404, 'SOBRE_NO_ENCONTRADO'],
    ['pagar desde una fuente de ingreso', { cuentaOrigenId: 'sueldo' }, 422, 'CUENTA_NO_PUEDE_PAGAR'],
    ['gastar directo de Por repartir', { sobreId: 'pr' }, 422, 'SOBRE_NO_ADMITE_GASTOS'],
    ['fecha sin periodo', { fecha: '2025-01-10' }, 422, 'SIN_PERIODO_PARA_LA_FECHA'],
    ['fecha posterior al periodo abierto, que ya venció', { fecha: '2025-08-20' }, 409, 'PERIODO_VENCIDO'],
    ['fecha que no existe', { fecha: '2025-02-30' }, 422, 'FECHA_INVALIDA'],
    ['monto en cero', { montoCentavos: '0' }, 422, 'MONTO_NO_POSITIVO'],
  ])('rechaza %s con el código de error que la interfaz sabrá explicar', async (_caso, cambio, estado, codigo) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviarGasto(app, { ...gastoValido, ...cambio });

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.guardadas).toHaveLength(0);
  });

  it('un error inesperado responde 500 sin mostrar detalles internos', async () => {
    const { memoria } = montarApp();
    const app = crearApp({
      repos: { ...memoria.repos, periodos: { ...memoria.repos.periodos, buscarQueIncluye: () => Promise.reject(new Error('conexión caída: host 10.0.0.5')) } },
      verificarToken: () => Promise.resolve(ANGEL),
    });
    const respuesta = await request(app).post('/gastos').set('Authorization', 'Bearer x').send(gastoValido);

    expect(respuesta.status).toBe(500);
    expect(JSON.stringify(respuesta.body)).not.toContain('10.0.0.5');
  });
});

describe('GET /salud', () => {
  it('responde sin necesitar sesión', async () => {
    const { app } = montarApp();
    const respuesta = await request(app).get('/salud');

    expect(respuesta.status).toBe(200);
  });
});

describe('fecha por omisión', () => {
  it('un gasto sin fecha se registra con el día de hoy de tu zona horaria', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/gastos', {
      cuentaOrigenId: 'debito',
      sobreId: 'comida',
      montoCentavos: '1000',
      descripcion: 'Sin fecha',
    });

    expect(respuesta.status).toBe(201);
    expect(memoria.guardadas[0]?.fecha).toBe('2025-06-20');
  });

  it('una asignación sin fecha también usa el día de hoy', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/asignaciones', { sobreId: 'comida', montoCentavos: '1000' });

    expect(memoria.presupuesto.find((movimiento) => movimiento.sobreId === 'comida')?.fecha).toBe('2025-06-20');
  });
});
