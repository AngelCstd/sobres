import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { cerrarJunioYAbrirJulio, enviar, montarApp, saldoDeSobre, texto } from './pruebas/escenario-http.js';

const asignacionValida = { sobreId: 'comida', montoCentavos: '400000', fecha: '2025-06-16' };
const movimientoValido = { sobreOrigenId: 'comida', sobreDestinoId: 'gatitos', montoCentavos: '50000', fecha: '2025-06-20' };

describe('POST /asignaciones', () => {
  it('asignar pasa el monto de Por repartir al sobre sin tocar ninguna cuenta', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/asignaciones', asignacionValida);

    expect(respuesta.status).toBe(201);
    expect(saldoDeSobre(memoria, 'pr')).toBe(-400_000n);
    expect(saldoDeSobre(memoria, 'comida')).toBe(400_000n);
    expect(memoria.guardadas).toHaveLength(0);
  });

  it('se puede asignar al Pago de tarjeta para cubrir deuda que ya existía', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/asignaciones', { ...asignacionValida, sobreId: 'pago-tarjeta' });

    expect(saldoDeSobre(memoria, 'pago-tarjeta')).toBe(400_000n);
  });

  it.each([
    ['un sobre que no existe', { sobreId: 'nada' }, 404, 'SOBRE_NO_ENCONTRADO'],
    ['asignar a Por repartir', { sobreId: 'pr' }, 422, 'MISMO_SOBRE'],
    ['una fecha de un periodo cerrado', { fecha: '2025-05-20' }, 409, 'PERIODO_CERRADO'],
    ['un monto en cero', { montoCentavos: '0' }, 422, 'MONTO_NO_POSITIVO'],
  ])('rechaza %s sin mover nada', async (_caso, cambio, estado, codigo) => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/asignaciones', { ...asignacionValida, ...cambio });

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
    expect(memoria.presupuesto).toHaveLength(0);
  });
});

describe('POST /movimientos-entre-sobres', () => {
  it('mover resta del sobre de origen y suma al de destino', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/movimientos-entre-sobres', movimientoValido);

    expect(respuesta.status).toBe(201);
    expect(saldoDeSobre(memoria, 'comida')).toBe(-50_000n);
    expect(saldoDeSobre(memoria, 'gatitos')).toBe(50_000n);
  });

  it('rechaza mover al mismo sobre con 422 MISMO_SOBRE', async () => {
    const { app, memoria } = montarApp();
    const respuesta = await enviar(app, '/movimientos-entre-sobres', { ...movimientoValido, sobreDestinoId: 'comida' });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'MISMO_SOBRE' });
    expect(memoria.presupuesto).toHaveLength(0);
  });
});

describe('idempotencia entre sobres', () => {
  it('con la misma clave, asignar dos veces devuelve el mismo grupo y solo asigna una vez', async () => {
    const { app, memoria } = montarApp();
    const asignacion = { sobreId: 'comida', montoCentavos: '5000', fecha: '2025-06-16' };
    const primera = await enviar(app, '/asignaciones', asignacion, 'doble-clic');
    const segunda = await enviar(app, '/asignaciones', asignacion, 'doble-clic');

    expect(segunda.body).toEqual(primera.body);
    expect(saldoDeSobre(memoria, 'comida')).toBe(5_000n);
  });

  it('con la misma clave, mover dos veces entre sobres solo mueve una vez', async () => {
    const { app, memoria } = montarApp();
    const movimiento = { sobreOrigenId: 'pr', sobreDestinoId: 'gatitos', montoCentavos: '700', fecha: '2025-06-16' };
    await enviar(app, '/movimientos-entre-sobres', movimiento, 'mover-1');
    await enviar(app, '/movimientos-entre-sobres', movimiento, 'mover-1');

    expect(saldoDeSobre(memoria, 'gatitos')).toBe(700n);
  });
});

describe('POST /movimientos-entre-sobres/:grupoId/reversa', () => {
  function deshacer(app: ReturnType<typeof montarApp>['app'], grupoId: string, clave?: string) {
    return enviar(app, `/movimientos-entre-sobres/${grupoId}/reversa`, {}, clave);
  }

  it('deshacer una asignación regresa el dinero a Por repartir', async () => {
    const { app, memoria } = montarApp();
    const asignacion = await enviar(app, '/asignaciones', asignacionValida);
    const respuesta = await deshacer(app, texto(asignacion, 'grupoId'));

    expect(respuesta.status).toBe(201);
    expect(saldoDeSobre(memoria, 'pr')).toBe(0n);
    expect(saldoDeSobre(memoria, 'comida')).toBe(0n);
  });

  it('deshacer un movimiento entre sobres regresa el dinero al sobre de donde salió', async () => {
    const { app, memoria } = montarApp();
    await enviar(app, '/asignaciones', asignacionValida);
    const movimiento = await enviar(app, '/movimientos-entre-sobres', movimientoValido);
    await deshacer(app, texto(movimiento, 'grupoId'));

    expect(saldoDeSobre(memoria, 'comida')).toBe(400_000n);
    expect(saldoDeSobre(memoria, 'gatitos')).toBe(0n);
  });

  it('lo deshecho sale marcado en el historial con su fecha y la reversa no aparece como fila', async () => {
    const { app } = montarApp();
    const asignacion = await enviar(app, '/asignaciones', asignacionValida);
    const grupoId = texto(asignacion, 'grupoId');
    await deshacer(app, grupoId);

    const detalle = await request(app).get(`/movimientos-entre-sobres/${grupoId}`).set('Authorization', 'Bearer token-valido');
    const lista = await request(app).get('/movimientos?tipo=sobres').set('Authorization', 'Bearer token-valido');

    expect(detalle.body).toMatchObject({ deshecha: true, deshechaEn: '2025-06-20' });
    expect(lista.body).toMatchObject({ movimientos: [{ id: grupoId, deshecha: true }] });
  });

  it('deshacer dos veces responde 409 la segunda vez', async () => {
    const { app } = montarApp();
    const asignacion = await enviar(app, '/asignaciones', asignacionValida);
    await deshacer(app, texto(asignacion, 'grupoId'));
    const segunda = await deshacer(app, texto(asignacion, 'grupoId'));

    expect(segunda.status).toBe(409);
    expect(segunda.body).toMatchObject({ codigo: 'MOVIMIENTO_ENTRE_SOBRES_YA_DESHECHO' });
  });

  it('repetir con la misma clave devuelve la misma reversa y no mueve otra vez', async () => {
    const { app, memoria } = montarApp();
    const asignacion = await enviar(app, '/asignaciones', asignacionValida);
    const primera = await deshacer(app, texto(asignacion, 'grupoId'), 'deshacer-1');
    const segunda = await deshacer(app, texto(asignacion, 'grupoId'), 'deshacer-1');

    expect(segunda.status).toBe(201);
    expect(texto(segunda, 'grupoId')).toBe(texto(primera, 'grupoId'));
    expect(saldoDeSobre(memoria, 'comida')).toBe(0n);
  });

  it('la reversa no se puede deshacer: responde 409', async () => {
    const { app } = montarApp();
    const asignacion = await enviar(app, '/asignaciones', asignacionValida);
    const reversa = await deshacer(app, texto(asignacion, 'grupoId'));
    const respuesta = await deshacer(app, texto(reversa, 'grupoId'));

    expect(respuesta.status).toBe(409);
  });

  it('un movimiento de un periodo cerrado no se deshace: responde 409', async () => {
    const { app, memoria } = montarApp();
    const asignacion = await enviar(app, '/asignaciones', { ...asignacionValida, sobreId: 'gatitos' });
    await cerrarJunioYAbrirJulio(app);
    const respuesta = await deshacer(app, texto(asignacion, 'grupoId'));

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO' });
    expect(saldoDeSobre(memoria, 'gatitos')).toBe(400_000n);
  });

  it('un movimiento que no existe responde 404', async () => {
    const { app } = montarApp();
    expect((await deshacer(app, 'grupo-99')).status).toBe(404);
  });
});
