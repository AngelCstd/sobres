import { describe, expect, it } from 'vitest';
import { cerrarJunioYAbrirJulio, descuadreTotal, enviar, montarApp, saldoDeCuenta, saldoDeSobre, texto } from './pruebas/escenario-http.js';

const gastoConTarjeta = {
  cuentaOrigenId: 'tarjeta',
  sobreId: 'comida',
  montoCentavos: '120000',
  fecha: '2025-06-20',
  descripcion: 'Cena',
};

describe('POST /transacciones/:id/reversa', () => {
  it('revertir un gasto con tarjeta regresa el dinero a la tarjeta, a Comida y quita lo apartado para pagarla', async () => {
    const { app, memoria } = montarApp();
    const gasto = await enviar(app, '/gastos', gastoConTarjeta);
    const respuesta = await enviar(app, `/transacciones/${texto(gasto, 'transaccionId')}/reversa`, { fecha: '2025-06-21' });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'tarjeta')).toBe(0n);
    expect(saldoDeSobre(memoria, 'comida')).toBe(0n);
    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(0n);
    expect(memoria.guardadas[1]).toMatchObject({ clase: 'reversa', revierteId: texto(gasto, 'transaccionId'), descripcion: 'Reversa: Cena' });
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('deshacer un gasto de un periodo ya cerrado responde 409 y pide hacer un ajuste', async () => {
    const { app, memoria } = montarApp();
    const gasto = await enviar(app, '/gastos', gastoConTarjeta);
    await cerrarJunioYAbrirJulio(app, { comida: 'pasar_al_siguiente_periodo' });
    const guardadasAntes = memoria.guardadas.length;
    const respuesta = await enviar(app, `/transacciones/${texto(gasto, 'transaccionId')}/reversa`, { fecha: '2025-07-02' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO' });
    expect(memoria.guardadas).toHaveLength(guardadasAntes);
  });

  it('deshacer un gasto capturado tarde en el periodo abierto sí se puede', async () => {
    const { app } = montarApp();
    await cerrarJunioYAbrirJulio(app, {});
    const gasto = await enviar(app, '/gastos', { ...gastoConTarjeta, fecha: '2025-06-28' });
    const respuesta = await enviar(app, `/transacciones/${texto(gasto, 'transaccionId')}/reversa`, { fecha: '2025-07-02' });

    expect(gasto.body).toMatchObject({ capturaTardia: true });
    expect(respuesta.status).toBe(201);
  });

  it('revertir un movimiento que no existe responde 404', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/transacciones/tx-99/reversa', { fecha: '2025-06-21' });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toMatchObject({ codigo: 'TRANSACCION_NO_ENCONTRADA' });
  });

  it('revertir dos veces el mismo gasto responde 409 la segunda vez', async () => {
    const { app } = montarApp();
    const gasto = await enviar(app, '/gastos', gastoConTarjeta);
    const ruta = `/transacciones/${texto(gasto, 'transaccionId')}/reversa`;
    await enviar(app, ruta, { fecha: '2025-06-21' });
    const segunda = await enviar(app, ruta, { fecha: '2025-06-22' });

    expect(segunda.status).toBe(409);
    expect(segunda.body).toMatchObject({ codigo: 'TRANSACCION_YA_REVERTIDA' });
  });

  it('una reversa no se revierte', async () => {
    const { app } = montarApp();
    const gasto = await enviar(app, '/gastos', gastoConTarjeta);
    const reversa = await enviar(app, `/transacciones/${texto(gasto, 'transaccionId')}/reversa`, { fecha: '2025-06-21' });
    const respuesta = await enviar(app, `/transacciones/${texto(reversa, 'transaccionId')}/reversa`, { fecha: '2025-06-22' });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'NO_SE_REVIERTE_UNA_REVERSA' });
  });
});

describe('idempotencia', () => {
  it('reusar una clave de un gasto para un ingreso responde 409 y no guarda el ingreso', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/gastos', gastoConTarjeta, 'clave-compartida');
    const respuesta = await enviar(
      app,
      '/ingresos',
      { fuenteId: 'sueldo', cuentaDestinoId: 'debito', montoCentavos: '100', fecha: '2025-06-20', descripcion: 'Extra' },
      'clave-compartida',
    );

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'CLAVE_DE_IDEMPOTENCIA_REUSADA' });
    expect(memoria.guardadas).toHaveLength(1);
  });

  it('repetir un envío devuelve exactamente la misma respuesta', async () => {
    const { app } = montarApp();
    const primera = await enviar(app, '/gastos', { ...gastoConTarjeta, fecha: '2025-05-20' }, 'tarde-1');
    const segunda = await enviar(app, '/gastos', { ...gastoConTarjeta, fecha: '2025-05-20' }, 'tarde-1');

    expect(segunda.body).toEqual(primera.body);
    expect(primera.body).toMatchObject({ capturaTardia: true });
  });
});

describe('errores de la petición', () => {
  it('un JSON mal formado responde 400 y no 500', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/gastos', {}).set('Content-Type', 'application/json').send('{"monto": ');

    expect(respuesta.status).toBe(400);
  });

  it('un monto más grande de lo que cabe en la base responde 400', async () => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/gastos', { ...gastoConTarjeta, montoCentavos: '9223372036854775808' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ campos: ['montoCentavos'] });
  });
});
