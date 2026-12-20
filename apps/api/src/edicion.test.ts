import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { enviar, filas, montarApp, texto } from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

const AUTORIZACION = 'Bearer token-valido';

function consultar({ app }: Montado, ruta: string) {
  return request(app).get(ruta).set('Authorization', AUTORIZACION);
}

function cambiar({ app }: Montado, ruta: string, cuerpo: object) {
  return request(app).patch(ruta).set('Authorization', AUTORIZACION).send(cuerpo);
}

function borrar({ app }: Montado, ruta: string) {
  return request(app).delete(ruta).set('Authorization', AUTORIZACION);
}

const gasto = { cuentaOrigenId: 'debito', sobreId: 'comida', montoCentavos: '3500', fecha: '2025-06-20', descripcion: 'Oxxo' };

function sobreDeLaLista(respuesta: { body: unknown }, sobreId: string): unknown {
  return filas(respuesta)
    .map((fila) => fila['sobre'] as { id: string })
    .find((sobre) => sobre.id === sobreId);
}

function idsDeSobres(respuesta: { body: unknown }): unknown[] {
  return filas(respuesta).map((fila) => (fila['sobre'] as { id: string }).id);
}

describe('PATCH y DELETE /sobres/:id', () => {
  it('cambia nombre y meta, y GET /sobres ya los muestra', async () => {
    const montado = montarApp();
    const respuesta = await cambiar(montado, '/sobres/comida', { nombre: 'Súper', metaCentavos: '450000' });

    expect(respuesta.status).toBe(204);
    expect(sobreDeLaLista(await consultar(montado, '/sobres?periodoId=junio'), 'comida')).toMatchObject({
      nombre: 'Súper',
      montoObjetivo: '450000',
    });
  });

  it('POST /sobres guarda el emoji y GET /sobres lo devuelve; sin emoji sale null', async () => {
    const montado = montarApp();
    const conEmoji = await enviar(montado.app, '/sobres', { nombre: 'Vacaciones', tipo: 'ahorro', icono: '🏖️' });
    const lista = await consultar(montado, '/sobres?periodoId=junio');

    expect(conEmoji.status).toBe(201);
    expect(sobreDeLaLista(lista, texto(conEmoji, 'id'))).toMatchObject({ nombre: 'Vacaciones', icono: '🏖️' });
    expect(sobreDeLaLista(lista, 'comida')).toMatchObject({ icono: null });
  });

  it('cambia el emoji de un sobre y se lo puede quitar con null', async () => {
    const montado = montarApp();
    await cambiar(montado, '/sobres/comida', { icono: '🛒' });
    const conEmoji = sobreDeLaLista(await consultar(montado, '/sobres?periodoId=junio'), 'comida');
    await cambiar(montado, '/sobres/comida', { icono: null });
    const sinEmoji = sobreDeLaLista(await consultar(montado, '/sobres?periodoId=junio'), 'comida');

    expect(conEmoji).toMatchObject({ icono: '🛒' });
    expect(sinEmoji).toMatchObject({ icono: null });
  });

  it('rechaza como emoji de sobre un texto que no es un solo emoji', async () => {
    const montado = montarApp();
    const alCrear = await enviar(montado.app, '/sobres', { nombre: 'Ropa', tipo: 'gasto', icono: 'ropa' });
    const alEditar = await cambiar(montado, '/sobres/comida', { icono: '🛒🛒' });

    expect(alCrear.status).toBe(400);
    expect(alEditar.status).toBe(400);
  });

  it('POST /sobres guarda la descripción y GET /sobres la devuelve; sin descripción sale null', async () => {
    const montado = montarApp();
    const conDescripcion = await enviar(montado.app, '/sobres', {
      nombre: 'IA',
      tipo: 'gasto',
      descripcion: '  Claude y Antigravity  ',
    });
    const lista = await consultar(montado, '/sobres?periodoId=junio');

    expect(conDescripcion.status).toBe(201);
    expect(sobreDeLaLista(lista, texto(conDescripcion, 'id'))).toMatchObject({ nombre: 'IA', descripcion: 'Claude y Antigravity' });
    expect(sobreDeLaLista(lista, 'comida')).toMatchObject({ descripcion: null });
  });

  it('cambia la descripción de un sobre y se quita con null o con texto vacío', async () => {
    const montado = montarApp();
    await cambiar(montado, '/sobres/comida', { descripcion: 'Súper y mercado' });
    const conDescripcion = sobreDeLaLista(await consultar(montado, '/sobres?periodoId=junio'), 'comida');
    await cambiar(montado, '/sobres/comida', { descripcion: null });
    const conNull = sobreDeLaLista(await consultar(montado, '/sobres?periodoId=junio'), 'comida');
    await cambiar(montado, '/sobres/comida', { descripcion: 'Otra vez' });
    await cambiar(montado, '/sobres/comida', { descripcion: '   ' });
    const conVacio = sobreDeLaLista(await consultar(montado, '/sobres?periodoId=junio'), 'comida');

    expect(conDescripcion).toMatchObject({ descripcion: 'Súper y mercado' });
    expect(conNull).toMatchObject({ descripcion: null });
    expect(conVacio).toMatchObject({ descripcion: null });
  });

  it('rechaza una descripción de sobre de más de 500 letras', async () => {
    const montado = montarApp();
    const larga = 'a'.repeat(501);
    const alCrear = await enviar(montado.app, '/sobres', { nombre: 'Ropa', tipo: 'gasto', descripcion: larga });
    const alEditar = await cambiar(montado, '/sobres/comida', { descripcion: larga });

    expect(alCrear.status).toBe(400);
    expect(alEditar.status).toBe(400);
  });

  it('archivar un sobre en ceros lo esconde de la lista y con incluirArchivados sale marcado', async () => {
    const montado = montarApp();
    await cambiar(montado, '/sobres/gatitos', { archivado: true });

    expect(idsDeSobres(await consultar(montado, '/sobres?periodoId=junio'))).not.toContain('gatitos');
    expect(sobreDeLaLista(await consultar(montado, '/sobres?periodoId=junio&incluirArchivados=true'), 'gatitos')).toMatchObject({
      archivado: true,
    });
  });

  it('al archivar un sobre su nombre queda libre para uno nuevo', async () => {
    const montado = montarApp();
    await cambiar(montado, '/sobres/gatitos', { archivado: true });
    const nuevo = await enviar(montado.app, '/sobres', { nombre: 'gatitos', tipo: 'ahorro' });

    expect(nuevo.status).toBe(201);
  });

  it('no archiva un sobre que todavía tiene dinero', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/gastos', gasto);
    const respuesta = await cambiar(montado, '/sobres/comida', { archivado: true });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'SOBRE_CON_SALDO' });
  });

  it.each([
    ['Por repartir', 'pr'],
    ['un Pago de tarjeta', 'pago-tarjeta'],
  ])('no deja editar %s porque lo maneja la app', async (_nombre, sobreId) => {
    const montado = montarApp();
    const respuesta = await cambiar(montado, `/sobres/${sobreId}`, { nombre: 'Otro' });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'SOBRE_DE_SISTEMA' });
  });

  it('elimina un sobre sin movimientos y ya no aparece ni con incluirArchivados', async () => {
    const montado = montarApp();
    const respuesta = await borrar(montado, '/sobres/gatitos');

    expect(respuesta.status).toBe(204);
    expect(idsDeSobres(await consultar(montado, '/sobres?periodoId=junio&incluirArchivados=true'))).not.toContain('gatitos');
  });

  it('no elimina un sobre con movimientos: hay que archivarlo', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/gastos', gasto);
    const respuesta = await borrar(montado, '/sobres/comida');

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'TIENE_MOVIMIENTOS' });
  });

  it.each([
    ['sin ningún cambio', {}],
    ['con un campo que no existe', { color: 'rosa' }],
    ['con nombre vacío', { nombre: '  ' }],
    ['con meta negativa', { metaCentavos: '-5' }],
  ])('rechaza un cambio %s con 400', async (_caso, cuerpo) => {
    const montado = montarApp();
    const respuesta = await cambiar(montado, '/sobres/comida', cuerpo);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ codigo: 'DATOS_INVALIDOS' });
  });

  it('responde 404 al editar un sobre que no existe', async () => {
    const montado = montarApp();
    const respuesta = await cambiar(montado, '/sobres/nada', { nombre: 'X' });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toMatchObject({ codigo: 'SOBRE_NO_ENCONTRADO' });
  });
});

describe('PATCH y DELETE /cuentas/:id', () => {
  it('POST /cuentas guarda el emoji y GET /cuentas lo devuelve', async () => {
    const montado = montarApp();
    const creada = await enviar(montado.app, '/cuentas', { nombre: 'Alcancía', tipo: 'efectivo', icono: '🐷' });

    expect(creada.status).toBe(201);
    expect(filas(await consultar(montado, '/cuentas'))).toContainEqual(
      expect.objectContaining({ id: texto(creada, 'id'), icono: '🐷', archivada: false }),
    );
  });

  it('renombra una cuenta, le cambia el emoji y se lo puede quitar con null', async () => {
    const montado = montarApp();
    await cambiar(montado, '/cuentas/efectivo', { nombre: 'Cartera', icono: '👛' });
    const conEmoji = filas(await consultar(montado, '/cuentas')).find((cuenta) => cuenta['id'] === 'efectivo');
    await cambiar(montado, '/cuentas/efectivo', { icono: null });
    const sinEmoji = filas(await consultar(montado, '/cuentas')).find((cuenta) => cuenta['id'] === 'efectivo');

    expect(conEmoji).toMatchObject({ nombre: 'Cartera', icono: '👛' });
    expect(sinEmoji).toMatchObject({ nombre: 'Cartera', icono: null });
  });

  it('no archiva una cuenta con saldo', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/gastos', gasto);
    const respuesta = await cambiar(montado, '/cuentas/debito', { archivado: true });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'CUENTA_CON_SALDO' });
  });

  it('archiva una fuente de ingreso aunque ya tenga ingresos, y se ve con incluirArchivados', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/ingresos', {
      fuenteId: 'sueldo',
      cuentaDestinoId: 'debito',
      montoCentavos: '100000',
      fecha: '2025-06-15',
      descripcion: 'Quincena',
    });
    const respuesta = await cambiar(montado, '/cuentas/sueldo', { archivado: true });

    expect(respuesta.status).toBe(204);
    expect(filas(await consultar(montado, '/cuentas')).map((cuenta) => cuenta['id'])).not.toContain('sueldo');
    expect(filas(await consultar(montado, '/cuentas?incluirArchivados=true'))).toContainEqual(
      expect.objectContaining({ id: 'sueldo', archivada: true }),
    );
  });

  it('archivar la tarjeta en ceros también esconde su Pago de tarjeta', async () => {
    const montado = montarApp();
    await cambiar(montado, '/cuentas/tarjeta', { archivado: true });

    expect(idsDeSobres(await consultar(montado, '/sobres?periodoId=junio'))).not.toContain('pago-tarjeta');
  });

  it('elimina una cuenta sin movimientos y no una con movimientos', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/gastos', gasto);
    const conMovimientos = await borrar(montado, '/cuentas/debito');
    const sinMovimientos = await borrar(montado, '/cuentas/efectivo');

    expect(conMovimientos.status).toBe(409);
    expect(conMovimientos.body).toMatchObject({ codigo: 'TIENE_MOVIMIENTOS' });
    expect(sinMovimientos.status).toBe(204);
  });

  it('por /cuentas no se editan categorías ni cuentas de otro usuario', async () => {
    const montado = montarApp();
    const categoria = await enviar(montado.app, '/categorias', { nombre: 'Café' });
    const comoCuenta = await cambiar(montado, `/cuentas/${texto(categoria, 'id')}`, { nombre: 'X' });
    const ajena = await cambiar(montado, '/cuentas/debito-ajeno', { nombre: 'X' });

    expect(comoCuenta.status).toBe(404);
    expect(ajena.status).toBe(404);
    expect(ajena.body).toMatchObject({ codigo: 'CUENTA_NO_ENCONTRADA' });
  });

  it('no acepta color en una cuenta: el color es solo de categorías', async () => {
    const montado = montarApp();
    const respuesta = await cambiar(montado, '/cuentas/debito', { color: 'rosa' });

    expect(respuesta.status).toBe(400);
  });
});

describe('PATCH y DELETE /categorias/:id', () => {
  it('cambia nombre, color y emoji de una categoría', async () => {
    const montado = montarApp();
    const id = texto(await enviar(montado.app, '/categorias', { nombre: 'Café' }), 'id');
    const respuesta = await cambiar(montado, `/categorias/${id}`, { nombre: 'Cafecito', color: 'terracota', icono: '☕' });

    expect(respuesta.status).toBe(204);
    expect(filas(await consultar(montado, '/categorias?periodoId=junio'))).toContainEqual(
      expect.objectContaining({ id, nombre: 'Cafecito', color: 'terracota', icono: '☕' }),
    );
  });

  it('archiva una categoría con gastos: se esconde, pero con incluirArchivados sale con lo gastado', async () => {
    const montado = montarApp();
    const id = texto(await enviar(montado.app, '/categorias', { nombre: 'Café' }), 'id');
    await enviar(montado.app, '/gastos', { ...gasto, categoriaId: id });
    const respuesta = await cambiar(montado, `/categorias/${id}`, { archivado: true });

    expect(respuesta.status).toBe(204);
    expect(filas(await consultar(montado, '/categorias?periodoId=junio')).map((fila) => fila['id'])).not.toContain(id);
    expect(filas(await consultar(montado, '/categorias?periodoId=junio&incluirArchivados=true'))).toContainEqual(
      expect.objectContaining({ id, archivada: true, gastado: '3500' }),
    );
  });

  it('elimina una categoría sin gastos y no una con gastos', async () => {
    const montado = montarApp();
    const sinGastos = texto(await enviar(montado.app, '/categorias', { nombre: 'Viajes' }), 'id');
    const conGastos = texto(await enviar(montado.app, '/categorias', { nombre: 'Café' }), 'id');
    await enviar(montado.app, '/gastos', { ...gasto, categoriaId: conGastos });

    expect((await borrar(montado, `/categorias/${sinGastos}`)).status).toBe(204);
    expect((await borrar(montado, `/categorias/${conGastos}`)).status).toBe(409);
  });

  it('la categoría de sistema Gastos no se edita ni se elimina', async () => {
    const montado = montarApp();
    const editar = await cambiar(montado, '/categorias/gastos', { nombre: 'Varios' });
    const eliminar = await borrar(montado, '/categorias/gastos');

    expect(editar.status).toBe(422);
    expect(editar.body).toMatchObject({ codigo: 'CUENTA_DE_SISTEMA' });
    expect(eliminar.status).toBe(422);
  });

  it('por /categorias no se editan cuentas de dinero', async () => {
    const montado = montarApp();
    const respuesta = await cambiar(montado, '/categorias/debito', { nombre: 'X' });

    expect(respuesta.status).toBe(404);
  });

  it('rechaza un color que no está en la paleta', async () => {
    const montado = montarApp();
    const id = texto(await enviar(montado.app, '/categorias', { nombre: 'Café' }), 'id');
    const respuesta = await cambiar(montado, `/categorias/${id}`, { color: 'verde-neon' });

    expect(respuesta.status).toBe(400);
  });
});

describe('GET /cuentas: entroEstePeriodo', () => {
  it('da lo que entró por cada fuente en el periodo abierto y null en las demás cuentas', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/ingresos', {
      fuenteId: 'sueldo',
      cuentaDestinoId: 'debito',
      montoCentavos: '1500000',
      fecha: '2025-06-15',
      descripcion: 'Quincena',
    });
    const cuentas = filas(await consultar(montado, '/cuentas'));

    expect(cuentas.find((cuenta) => cuenta['id'] === 'sueldo')).toMatchObject({ entroEstePeriodo: '1500000' });
    expect(cuentas.find((cuenta) => cuenta['id'] === 'debito')).toMatchObject({ entroEstePeriodo: null });
  });

  it('una fuente sin ingresos en el periodo da cero', async () => {
    const montado = montarApp();
    const cuentas = filas(await consultar(montado, '/cuentas'));

    expect(cuentas.find((cuenta) => cuenta['id'] === 'sueldo')).toMatchObject({ entroEstePeriodo: '0' });
  });
});
