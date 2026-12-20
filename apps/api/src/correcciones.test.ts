import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  type AppDePrueba,
  cerrarJunioYAbrirJulio,
  descuadreTotal,
  enviar,
  montarApp,
  saldoDeCuenta,
  saldoDeSobre,
  texto,
} from './pruebas/escenario-http.js';

const gasto = { cuentaOrigenId: 'debito', sobreId: 'comida', montoCentavos: '12000', fecha: '2025-06-20', descripcion: 'Cena' };

const ingreso = { fuenteId: 'sueldo', cuentaDestinoId: 'debito', montoCentavos: '500000', fecha: '2025-06-15', descripcion: 'Quincena' };

function corregir(app: AppDePrueba, transaccionId: string, cuerpo: object, clave?: string) {
  return enviar(app, `/transacciones/${transaccionId}/correccion`, cuerpo, clave);
}

describe('POST /transacciones/:id/correccion', () => {
  it('corregir el monto de un gasto deja solo el monto nuevo en la cuenta y en el sobre', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const respuesta = await corregir(app, texto(original, 'transaccionId'), {
      tipo: 'gasto',
      datos: { ...gasto, montoCentavos: '9000' },
    });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'debito')).toBe(-9000n);
    expect(saldoDeSobre(memoria, 'comida')).toBe(-9000n);
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('la corrección guarda la reversa del original y la nueva transacción ligada a él', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const originalId = texto(original, 'transaccionId');
    const respuesta = await corregir(app, originalId, { tipo: 'gasto', datos: { ...gasto, montoCentavos: '9000' } });

    expect(memoria.guardadas).toHaveLength(3);
    expect(memoria.guardadas[1]).toMatchObject({ clase: 'reversa', revierteId: originalId, descripcion: 'Reversa: Cena' });
    expect(memoria.guardadas[2]).toMatchObject({
      transaccionId: texto(respuesta, 'transaccionId'),
      clase: 'gasto',
      corrige: { transaccionId: originalId },
    });
  });

  it('un gasto se puede corregir a pago dividido con una parte prestada', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const respuesta = await corregir(app, texto(original, 'transaccionId'), {
      tipo: 'pago',
      datos: {
        cuentaOrigenId: 'debito',
        montoCentavos: '12000',
        fecha: '2025-06-20',
        descripcion: 'Cena',
        partes: [
          { tipo: 'gasto', montoCentavos: '6000', sobreId: 'comida' },
          { tipo: 'prestamo', montoCentavos: '6000', sobreId: 'comida', cuentaPersonaId: 'ana' },
        ],
      },
    });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'ana')).toBe(6000n);
    expect(memoria.guardadas[2]).toMatchObject({ clase: 'pago_dividido' });
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('corregir un ingreso cambia el monto que entró', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/ingresos', ingreso);
    const respuesta = await corregir(app, texto(original, 'transaccionId'), {
      tipo: 'ingreso',
      datos: { ...ingreso, montoCentavos: '450000' },
    });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'debito')).toBe(450000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(450000n);
  });

  it('corregir lo que me prestaron cambia lo que le debo a la persona y lo que entró a Por repartir', async () => {
    const { app, memoria } = montarApp();
    const deuda = { cuentaEfectivoId: 'debito', cuentaPersonaId: 'ana', montoCentavos: '200000', fecha: '2025-06-18', descripcion: 'Me prestó Ana' };
    const original = await enviar(app, '/deudas', deuda);
    const respuesta = await corregir(app, texto(original, 'transaccionId'), {
      tipo: 'deuda',
      datos: { ...deuda, montoCentavos: '150000' },
    });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'ana')).toBe(-150000n);
    expect(saldoDeSobre(memoria, 'pr')).toBe(150000n);
    expect(memoria.guardadas[2]).toMatchObject({ clase: 'deuda' });
    expect(descuadreTotal(memoria)).toBe(0n);
  });

  it('un gasto no se corrige a lo que me prestaron: responde 422 y no guarda nada', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const respuesta = await corregir(app, texto(original, 'transaccionId'), {
      tipo: 'deuda',
      datos: { cuentaEfectivoId: 'debito', cuentaPersonaId: 'ana', montoCentavos: '12000', fecha: '2025-06-20', descripcion: 'Cena' },
    });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'CORRECCION_DE_OTRO_TIPO' });
    expect(memoria.guardadas).toHaveLength(1);
  });

  it('un gasto no se corrige a ingreso: responde 422 y no guarda nada', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const respuesta = await corregir(app, texto(original, 'transaccionId'), { tipo: 'ingreso', datos: ingreso });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'CORRECCION_DE_OTRO_TIPO' });
    expect(memoria.guardadas).toHaveLength(1);
  });

  it('un movimiento de un periodo cerrado no se corrige: responde 409 y pide un ajuste', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    await cerrarJunioYAbrirJulio(app, { comida: 'cubrir' });
    const guardadasAntes = memoria.guardadas.length;
    const respuesta = await corregir(app, texto(original, 'transaccionId'), {
      tipo: 'gasto',
      datos: { ...gasto, fecha: '2025-07-02' },
    });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO' });
    expect(memoria.guardadas).toHaveLength(guardadasAntes);
  });

  it('un movimiento ya deshecho no se corrige: responde 409', async () => {
    const { app } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const originalId = texto(original, 'transaccionId');
    await enviar(app, `/transacciones/${originalId}/reversa`, { fecha: '2025-06-21' });
    const respuesta = await corregir(app, originalId, { tipo: 'gasto', datos: gasto });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'TRANSACCION_YA_REVERTIDA' });
  });

  it('corregir dos veces el mismo original responde 409 la segunda vez', async () => {
    const { app } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const originalId = texto(original, 'transaccionId');
    await corregir(app, originalId, { tipo: 'gasto', datos: { ...gasto, montoCentavos: '9000' } });
    const segunda = await corregir(app, originalId, { tipo: 'gasto', datos: { ...gasto, montoCentavos: '8000' } });

    expect(segunda.status).toBe(409);
    expect(segunda.body).toMatchObject({ codigo: 'TRANSACCION_YA_REVERTIDA' });
  });

  it('una corrección también se puede corregir', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const primera = await corregir(app, texto(original, 'transaccionId'), { tipo: 'gasto', datos: { ...gasto, montoCentavos: '9000' } });
    const segunda = await corregir(app, texto(primera, 'transaccionId'), { tipo: 'gasto', datos: { ...gasto, montoCentavos: '7000' } });

    expect(segunda.status).toBe(201);
    expect(saldoDeCuenta(memoria, 'debito')).toBe(-7000n);
  });

  it('repetir la corrección con la misma clave devuelve la misma respuesta y no guarda otra vez', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const cuerpo = { tipo: 'gasto', datos: { ...gasto, montoCentavos: '9000' } };
    const primera = await corregir(app, texto(original, 'transaccionId'), cuerpo, 'correccion-1');
    const repetida = await corregir(app, texto(original, 'transaccionId'), cuerpo, 'correccion-1');

    expect(repetida.status).toBe(201);
    expect(repetida.body).toEqual(primera.body);
    expect(memoria.guardadas).toHaveLength(3);
  });

  it('si los datos nuevos no se pueden guardar, el original queda sin deshacer', async () => {
    const { app, memoria } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const respuesta = await corregir(app, texto(original, 'transaccionId'), {
      tipo: 'gasto',
      datos: { ...gasto, sobreId: 'pago-tarjeta' },
    });

    expect(respuesta.status).toBeGreaterThanOrEqual(400);
    expect(memoria.guardadas).toHaveLength(1);
    expect(saldoDeCuenta(memoria, 'debito')).toBe(-12000n);
  });

  it('un tipo desconocido o datos de más responden 400', async () => {
    const { app } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const id = texto(original, 'transaccionId');
    const tipoRaro = await corregir(app, id, { tipo: 'cobro', datos: gasto });
    const campoDeMas = await corregir(app, id, { tipo: 'gasto', datos: gasto, fecha: '2025-06-21' });

    expect(tipoRaro.status).toBe(400);
    expect(campoDeMas.status).toBe(400);
  });

  it('en el historial el original dice quién lo corrigió y la corrección a quién corrige', async () => {
    const { app } = montarApp();
    const original = await enviar(app, '/gastos', gasto);
    const originalId = texto(original, 'transaccionId');
    const correccion = await corregir(app, originalId, { tipo: 'gasto', datos: { ...gasto, montoCentavos: '9000' } });
    const correccionId = texto(correccion, 'transaccionId');
    const consulta = (id: string) => request(app).get(`/transacciones/${id}`).set('Authorization', 'Bearer token-valido');

    expect((await consulta(originalId)).body).toMatchObject({ deshecha: true, corregidaPorId: correccionId });
    expect((await consulta(correccionId)).body).toMatchObject({ corrigeId: originalId, corregidaPorId: null });
  });
});
