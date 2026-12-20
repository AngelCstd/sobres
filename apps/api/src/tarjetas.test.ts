import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { type AppDePrueba, enviar, filas, montarApp, texto } from './pruebas/escenario-http.js';

function consultar(app: AppDePrueba, ruta: string) {
  return request(app).get(ruta).set('Authorization', 'Bearer token-valido');
}

function cambiarDias(app: AppDePrueba, cuentaId: string, cuerpo: object) {
  return request(app).put(`/tarjetas/${cuentaId}/dias`).set('Authorization', 'Bearer token-valido').send(cuerpo);
}

const gastoConTarjeta = (fecha: string, montoCentavos: string) => ({
  cuentaOrigenId: 'tarjeta',
  sobreId: 'comida',
  montoCentavos,
  fecha,
  descripcion: 'Súper',
});

async function tarjeta(app: AppDePrueba, cuentaId: string): Promise<Record<string, unknown> | undefined> {
  return filas(await consultar(app, '/tarjetas')).find((fila) => fila['id'] === cuentaId);
}

describe('GET /tarjetas', () => {
  it('una tarjeta sin día de corte aparece con su saldo y sin ciclo', async () => {
    const { app } = montarApp();

    expect(await tarjeta(app, 'tarjeta')).toMatchObject({ saldo: '0', diaDeCorte: null, diaLimite: null, ciclo: null });
  });

  it('solo lista tarjetas, no el débito ni las personas', async () => {
    const { app } = montarApp();

    expect(filas(await consultar(app, '/tarjetas')).map((fila) => fila['id'])).toEqual(['tarjeta']);
  });

  it('con corte el 5 y límite el 25, el 20 de junio dice cuánto pagar del corte, lo gastado después y que faltan 5 días', async () => {
    const { app } = montarApp();
    await cambiarDias(app, 'tarjeta', { diaDeCorte: 5, diaLimite: 25 });
    await enviar(app, '/gastos', gastoConTarjeta('2025-06-03', '100000'));
    await enviar(app, '/gastos', gastoConTarjeta('2025-06-18', '30000'));

    expect(await tarjeta(app, 'tarjeta')).toMatchObject({
      diaDeCorte: 5,
      diaLimite: 25,
      ciclo: {
        ultimoCorte: '2025-06-05',
        siguienteCorte: '2025-07-05',
        fechaLimite: '2025-06-25',
        diasParaLaFechaLimite: 5,
        porPagarDelCorte: '100000',
        gastadoDesdeElCorte: '30000',
      },
    });
  });

  it('lo que pago después del corte baja lo que falta pagar del corte', async () => {
    const { app } = montarApp();
    await cambiarDias(app, 'tarjeta', { diaDeCorte: 5, diaLimite: 25 });
    await enviar(app, '/gastos', gastoConTarjeta('2025-06-03', '100000'));
    await enviar(app, '/transferencias', {
      cuentaOrigenId: 'debito',
      cuentaDestinoId: 'tarjeta',
      montoCentavos: '40000',
      fecha: '2025-06-19',
      descripcion: 'Abono',
    });

    expect(await tarjeta(app, 'tarjeta')).toMatchObject({ ciclo: { porPagarDelCorte: '60000' } });
  });
});

describe('días de corte y límite', () => {
  it('crear una tarjeta con sus días los guarda', async () => {
    const { app } = montarApp();
    const creada = await enviar(app, '/cuentas', { nombre: 'Nu', tipo: 'tarjeta', diaDeCorte: 12, diaLimite: 2 });

    expect(creada.status).toBe(201);
    expect(await tarjeta(app, texto(creada, 'id'))).toMatchObject({ diaDeCorte: 12, diaLimite: 2 });
  });

  it('cambiar los días de una tarjeta responde 204 y se ven al consultar', async () => {
    const { app } = montarApp();
    const respuesta = await cambiarDias(app, 'tarjeta', { diaDeCorte: 18, diaLimite: 8 });

    expect(respuesta.status).toBe(204);
    expect(await tarjeta(app, 'tarjeta')).toMatchObject({ diaDeCorte: 18, diaLimite: 8 });
  });

  it.each([
    ['en una cuenta de débito', 'debito', { diaDeCorte: 5, diaLimite: 25 }, 422, 'CUENTA_NO_ES_TARJETA'],
    ['con día de corte en cero', 'tarjeta', { diaDeCorte: 0, diaLimite: 25 }, 422, 'DIA_DE_TARJETA_INVALIDO'],
    ['con día límite en 32', 'tarjeta', { diaDeCorte: 5, diaLimite: 32 }, 422, 'DIA_DE_TARJETA_INVALIDO'],
    ['en una cuenta que no existe', 'no-existe', { diaDeCorte: 5, diaLimite: 25 }, 404, 'CUENTA_NO_ENCONTRADA'],
  ])('rechaza cambiar los días %s', async (_caso, cuentaId, dias, estado, codigo) => {
    const { app } = montarApp();
    const respuesta = await cambiarDias(app, cuentaId, dias);

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
  });

  it('cambiar los días con texto en lugar de números responde 400', async () => {
    const { app } = montarApp();

    expect((await cambiarDias(app, 'tarjeta', { diaDeCorte: '5', diaLimite: 25 })).status).toBe(400);
  });

  it.each([
    ['una cuenta de débito con días de tarjeta', { nombre: 'Banorte', tipo: 'efectivo', diaDeCorte: 5, diaLimite: 25 }, 'CUENTA_NO_ES_TARJETA'],
    ['una tarjeta con día de corte pero sin día límite', { nombre: 'Nu', tipo: 'tarjeta', diaDeCorte: 5 }, 'DIA_DE_TARJETA_INVALIDO'],
  ])('rechaza crear %s', async (_caso, cuerpo, codigo) => {
    const { app } = montarApp();
    const respuesta = await enviar(app, '/cuentas', cuerpo);

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo });
  });
});
