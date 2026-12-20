import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { enviar, filas, montarApp, saldoDeCuenta, saldoDeSobre, texto } from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

const AUTORIZACION = 'Bearer token-valido';

function consultar({ app }: Montado, ruta: string) {
  return request(app).get(ruta).set('Authorization', AUTORIZACION);
}

function cambiar({ app }: Montado, ruta: string, cuerpo: object) {
  return request(app).patch(ruta).set('Authorization', AUTORIZACION).send(cuerpo);
}

async function conGbm(): Promise<{ montado: Montado; gbm: string }> {
  const montado = montarApp();
  await enviar(montado.app, '/ingresos', {
    fuenteId: 'sueldo',
    cuentaDestinoId: 'debito',
    montoCentavos: '1000000',
    fecha: '2025-06-15',
    descripcion: 'Sueldo',
  });
  const cuenta = await enviar(montado.app, '/cuentas', { nombre: 'GBM', tipo: 'inversion', oculta: true });
  const gbm = texto(cuenta, 'id');
  await enviar(montado.app, '/transferencias', {
    cuentaOrigenId: 'debito',
    cuentaDestinoId: gbm,
    montoCentavos: '500000',
    fecha: '2025-06-16',
    descripcion: 'A GBM',
  });
  await enviar(montado.app, '/asignaciones', { sobreId: 'gatitos', montoCentavos: '500000', fecha: '2025-06-16' });
  return { montado, gbm };
}

function actualizar({ app }: Montado, cuentaId: string, cuerpo: object, clave?: string) {
  return enviar(app, `/cuentas/${cuentaId}/saldo-de-inversion`, cuerpo, clave);
}

function cuentaDeLaLista(respuesta: { body: unknown }, cuentaId: string): Record<string, unknown> | undefined {
  return filas(respuesta).find((fila) => fila['id'] === cuentaId);
}

describe('cuentas de inversión y ocultas', () => {
  it('una cuenta de inversión se guarda como efectivo, marcada como inversión y oculta', async () => {
    const { montado, gbm } = await conGbm();

    expect(cuentaDeLaLista(await consultar(montado, '/cuentas'), gbm)).toMatchObject({
      nombre: 'GBM',
      tipo: 'efectivo',
      esInversion: true,
      oculta: true,
      saldo: '500000',
    });
  });

  it('el inicio no cuenta las cuentas ocultas en tienes y las suma aparte', async () => {
    const { montado } = await conGbm();
    const resumen = await consultar(montado, '/resumen');

    expect((resumen.body as Record<string, unknown>)['dinero']).toMatchObject({
      efectivoYDebito: '500000',
      tienes: '500000',
      enCuentasOcultas: '500000',
    });
  });

  it('una cuenta se puede ocultar y volver a mostrar con PATCH', async () => {
    const montado = montarApp();
    await cambiar(montado, '/cuentas/efectivo', { oculta: true });
    const oculta = cuentaDeLaLista(await consultar(montado, '/cuentas'), 'efectivo');
    await cambiar(montado, '/cuentas/efectivo', { oculta: false });
    const visible = cuentaDeLaLista(await consultar(montado, '/cuentas'), 'efectivo');

    expect(oculta).toMatchObject({ oculta: true, esInversion: false });
    expect(visible).toMatchObject({ oculta: false });
  });

  it('la cuenta de una persona o una fuente de ingreso no se oculta: responde 422', async () => {
    const montado = montarApp();
    const persona = await cambiar(montado, '/cuentas/ana', { oculta: true });
    const fuente = await enviar(montado.app, '/cuentas', { nombre: 'Bonos', tipo: 'ingreso', oculta: true });

    expect(persona.status).toBe(422);
    expect(persona.body).toMatchObject({ codigo: 'CUENTA_NO_SE_OCULTA' });
    expect(fuente.status).toBe(422);
  });
});

describe('POST /cuentas/:id/saldo-de-inversion', () => {
  it('si GBM dice más, registra la ganancia desde Rendimientos GBM y la suma directo al sobre elegido', async () => {
    const { montado, gbm } = await conGbm();
    const respuesta = await actualizar(montado, gbm, { saldoRealCentavos: '520000', sobreId: 'gatitos' });

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(montado.memoria, gbm)).toBe(520000n);
    expect(saldoDeSobre(montado.memoria, 'gatitos')).toBe(520000n);
    expect(saldoDeSobre(montado.memoria, 'pr')).toBe(500000n);
    expect(saldoDeSobre(montado.memoria, 'pr') + saldoDeSobre(montado.memoria, 'gatitos')).toBe(
      saldoDeCuenta(montado.memoria, 'debito') + saldoDeCuenta(montado.memoria, gbm),
    );
  });

  it('la ganancia cuenta en lo que entró por la fuente Rendimientos GBM, que se crea sola', async () => {
    const { montado, gbm } = await conGbm();
    await actualizar(montado, gbm, { saldoRealCentavos: '520000', sobreId: 'gatitos' });
    const fuente = filas(await consultar(montado, '/cuentas')).find((fila) => fila['nombre'] === 'Rendimientos GBM');

    expect(fuente).toMatchObject({ tipo: 'ingreso', entroEstePeriodo: '20000' });
  });

  it('si GBM dice menos, registra un gasto en la categoría Pérdida de inversión y lo resta del sobre', async () => {
    const { montado, gbm } = await conGbm();
    const respuesta = await actualizar(montado, gbm, { saldoRealCentavos: '470000', sobreId: 'gatitos' });
    const categorias = await consultar(montado, '/categorias?periodoId=junio');
    const perdida = filas(categorias).find((fila) => fila['nombre'] === 'Pérdida de inversión');

    expect(respuesta.status).toBe(201);
    expect(saldoDeCuenta(montado.memoria, gbm)).toBe(470000n);
    expect(saldoDeSobre(montado.memoria, 'gatitos')).toBe(470000n);
    expect(perdida).toMatchObject({ gastado: '30000' });
  });

  it('una segunda ganancia usa la misma fuente de rendimientos y no crea otra', async () => {
    const { montado, gbm } = await conGbm();
    await actualizar(montado, gbm, { saldoRealCentavos: '520000', sobreId: 'gatitos' });
    await actualizar(montado, gbm, { saldoRealCentavos: '530000', sobreId: 'gatitos' });
    const fuentes = filas(await consultar(montado, '/cuentas')).filter((fila) => fila['nombre'] === 'Rendimientos GBM');

    expect(fuentes).toHaveLength(1);
    expect(fuentes[0]).toMatchObject({ entroEstePeriodo: '30000' });
  });

  it('con la misma clave no registra dos veces', async () => {
    const { montado, gbm } = await conGbm();
    await actualizar(montado, gbm, { saldoRealCentavos: '520000', sobreId: 'gatitos' }, 'gbm-1');
    await actualizar(montado, gbm, { saldoRealCentavos: '520000', sobreId: 'gatitos' }, 'gbm-1');

    expect(saldoDeCuenta(montado.memoria, gbm)).toBe(520000n);
  });

  it.each([
    ['la cuenta no es de inversión', 'debito', { saldoRealCentavos: '1', sobreId: 'gatitos' }, 422, 'CUENTA_NO_ES_DE_INVERSION'],
    ['el saldo real es igual al registrado', 'gbm', { saldoRealCentavos: '500000', sobreId: 'gatitos' }, 422, 'SIN_DIFERENCIA'],
    ['el sobre es el Pago de tarjeta', 'gbm', { saldoRealCentavos: '1', sobreId: 'pago-tarjeta' }, 422, 'SOBRE_NO_PUEDE_DAR_DINERO'],
  ])('responde con error si %s', async (_caso, cuenta, cuerpo, estado, codigo) => {
    const { montado, gbm } = await conGbm();
    const respuesta = await actualizar(montado, cuenta === 'gbm' ? gbm : cuenta, cuerpo);

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
  });

  it('pide el sobre y no acepta saldo negativo ni campos de más', async () => {
    const { montado, gbm } = await conGbm();
    const sinSobre = await actualizar(montado, gbm, { saldoRealCentavos: '1' });
    const negativo = await actualizar(montado, gbm, { saldoRealCentavos: '-1', sobreId: 'gatitos' });
    const conFecha = await actualizar(montado, gbm, { saldoRealCentavos: '1', sobreId: 'gatitos', fecha: '2025-06-20' });

    expect([sinSobre.status, negativo.status, conFecha.status]).toEqual([400, 400, 400]);
  });
});
