import request from 'supertest';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { type AppDePrueba, enviar, montarApp, texto } from './pruebas/escenario-http.js';

function consultar(app: AppDePrueba, ruta: string) {
  return request(app).get(ruta).set('Authorization', 'Bearer token-valido');
}

const fila = z.record(z.string(), z.unknown());
const pagina = z.object({ movimientos: z.array(fila), siguiente: z.string().nullable() });

async function historial(app: AppDePrueba, consulta = '') {
  const respuesta = await consultar(app, `/movimientos${consulta}`);
  return pagina.parse(respuesta.body);
}

function gasto(cambios: object = {}) {
  return { cuentaOrigenId: 'debito', sobreId: 'comida', montoCentavos: '3500', fecha: '2025-06-20', descripcion: 'Oxxo', ...cambios };
}

const ingreso = {
  fuenteId: 'sueldo',
  cuentaDestinoId: 'debito',
  montoCentavos: '1500000',
  fecha: '2025-06-15',
  descripcion: 'Quincena',
};

async function prepararMovimientos(app: AppDePrueba) {
  const categoria = texto(await enviar(app, '/categorias', { nombre: 'Café', icono: '☕' }), 'id');
  await enviar(app, '/ingresos', ingreso);
  const asignacion = await enviar(app, '/asignaciones', { sobreId: 'comida', montoCentavos: '500000', fecha: '2025-06-16' });
  const cafe = await enviar(app, '/gastos', gasto({ categoriaId: categoria, descripcion: 'Café con Ana', notas: 'El de la esquina' }));
  return { categoria, grupoId: texto(asignacion, 'grupoId'), cafeId: texto(cafe, 'transaccionId') };
}

describe('GET /movimientos', () => {
  it('da gastos, ingresos y asignaciones del más reciente al más antiguo', async () => {
    const { app } = montarApp();
    await prepararMovimientos(app);

    const { movimientos, siguiente } = await historial(app);

    expect(movimientos.map((movimiento) => [movimiento['origen'], movimiento['clase'], movimiento['fecha']])).toEqual([
      ['transaccion', 'gasto', '2025-06-20'],
      ['sobres', 'asignacion', '2025-06-16'],
      ['transaccion', 'ingreso', '2025-06-15'],
    ]);
    expect(siguiente).toBeNull();
  });

  it('cada gasto trae monto como texto, cuenta, categoría con emoji, sobres y notas', async () => {
    const { app } = montarApp();
    const { categoria, cafeId } = await prepararMovimientos(app);

    const { movimientos } = await historial(app);

    expect(movimientos[0]).toEqual({
      origen: 'transaccion',
      id: cafeId,
      fecha: '2025-06-20',
      descripcion: 'Café con Ana',
      notas: 'El de la esquina',
      clase: 'gasto',
      monto: '-3500',
      cuenta: { id: 'debito', nombre: 'debito', tipo: 'efectivo' },
      categoria: { id: categoria, nombre: 'Café', color: null, icono: '☕' },
      sobres: [{ id: 'comida', nombre: 'comida' }],
      deshecha: false,
      corrigeId: null,
      corregidaPorId: null,
    });
  });

  it('una asignación sale con de dónde salió el dinero, a qué sobre fue y el monto', async () => {
    const { app } = montarApp();
    const { grupoId } = await prepararMovimientos(app);

    const { movimientos } = await historial(app, '?tipo=sobres');

    expect(movimientos).toEqual([
      {
        origen: 'sobres',
        id: grupoId,
        fecha: '2025-06-16',
        clase: 'asignacion',
        monto: '500000',
        desde: { id: 'pr', nombre: 'pr' },
        hacia: { id: 'comida', nombre: 'comida' },
        deshecha: false,
      },
    ]);
  });

  it.each([
    ['gasto', ['gasto']],
    ['ingreso', ['ingreso']],
    ['sobres', ['asignacion']],
    ['prestamo', []],
  ])('con tipo=%s solo da esa clase de movimientos', async (tipo, clases) => {
    const { app } = montarApp();
    await prepararMovimientos(app);

    const { movimientos } = await historial(app, `?tipo=${tipo}`);

    expect(movimientos.map((movimiento) => movimiento['clase'])).toEqual(clases);
  });

  it('busca sin importar acentos ni mayúsculas, también en las notas', async () => {
    const { app } = montarApp();
    const { cafeId } = await prepararMovimientos(app);

    const porDescripcion = await historial(app, '?buscar=CAFE');
    const porNotas = await historial(app, `?buscar=${encodeURIComponent('esquina')}`);

    expect(porDescripcion.movimientos.map((movimiento) => movimiento['id'])).toEqual([cafeId]);
    expect(porNotas.movimientos.map((movimiento) => movimiento['id'])).toEqual([cafeId]);
  });

  it('con cuentaId da el monto visto desde esa cuenta y deja fuera las asignaciones', async () => {
    const { app } = montarApp();
    await prepararMovimientos(app);

    const { movimientos } = await historial(app, '?cuentaId=debito');

    expect(movimientos.map((movimiento) => [movimiento['clase'], movimiento['monto']])).toEqual([
      ['gasto', '-3500'],
      ['ingreso', '1500000'],
    ]);
  });

  it('con sobreId da gastos y asignaciones de ese sobre con el monto del sobre', async () => {
    const { app } = montarApp();
    await prepararMovimientos(app);

    const { movimientos } = await historial(app, '?sobreId=comida');

    expect(movimientos.map((movimiento) => [movimiento['clase'], movimiento['monto']])).toEqual([
      ['gasto', '-3500'],
      ['asignacion', '500000'],
    ]);
  });

  it('con periodoId solo da lo de ese periodo', async () => {
    const { app } = montarApp();
    await prepararMovimientos(app);

    expect((await historial(app, '?periodoId=mayo')).movimientos).toEqual([]);
    expect((await historial(app, '?periodoId=junio')).movimientos).toHaveLength(3);
  });

  it('lo deshecho sale marcado y la reversa no aparece en la lista', async () => {
    const { app } = montarApp();
    const { cafeId } = await prepararMovimientos(app);
    await enviar(app, `/transacciones/${cafeId}/reversa`, { fecha: '2025-06-21' });

    const { movimientos } = await historial(app, '?tipo=gasto');

    expect(movimientos).toEqual([expect.objectContaining({ id: cafeId, deshecha: true })]);
  });

  it('pagina con limite y el cursor de siguiente continúa sin repetir', async () => {
    const { app } = montarApp();
    await prepararMovimientos(app);

    const primera = await historial(app, '?limite=2');
    const segunda = await historial(app, `?limite=2&cursor=${primera.siguiente ?? ''}`);

    expect(primera.movimientos.map((movimiento) => movimiento['clase'])).toEqual(['gasto', 'asignacion']);
    expect(segunda.movimientos.map((movimiento) => movimiento['clase'])).toEqual(['ingreso']);
    expect(segunda.siguiente).toBeNull();
  });

  it.each([
    ['un cursor que no vino del servidor', '?cursor=hola'],
    ['un tipo que no existe', '?tipo=regalos'],
    ['un límite mayor a 100', '?limite=500'],
  ])('rechaza %s con 400', async (_caso, consulta) => {
    const { app } = montarApp();
    const respuesta = await consultar(app, `/movimientos${consulta}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ codigo: 'DATOS_INVALIDOS' });
  });
});

describe('GET /transacciones/:id', () => {
  it('da el detalle con cada línea de cuenta, sus notas y los sobres que tocó', async () => {
    const { app } = montarApp();
    const { categoria, cafeId } = await prepararMovimientos(app);

    const respuesta = await consultar(app, `/transacciones/${cafeId}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({
      origen: 'transaccion',
      id: cafeId,
      clase: 'gasto',
      periodoId: 'junio',
      deshecha: false,
      revierteId: null,
      sobres: [{ sobreId: 'comida', nombre: 'comida', tipo: 'gasto', monto: '-3500' }],
    });
    const cuentas = z.object({ cuentas: z.array(fila) }).parse(respuesta.body).cuentas;
    expect(cuentas.find((linea) => linea['cuentaId'] === 'debito')).toMatchObject({ monto: '-3500' });
    expect(cuentas.find((linea) => linea['cuentaId'] === categoria)).toMatchObject({ monto: '3500' });
  });

  it('un pago dividido trae sus partes emparejadas aunque dos partes tengan el mismo monto', async () => {
    const { app } = montarApp();
    await enviar(app, '/ingresos', ingreso);
    const pago = await enviar(app, '/pagos', {
      cuentaOrigenId: 'debito',
      montoCentavos: '12000',
      fecha: '2025-06-20',
      descripcion: 'Cena',
      partes: [
        { tipo: 'prestamo', montoCentavos: '6000', sobreId: 'pr', cuentaPersonaId: 'ana', notas: 'Su mitad' },
        { tipo: 'gasto', montoCentavos: '6000', sobreId: 'comida' },
      ],
    });

    const respuesta = await consultar(app, `/transacciones/${texto(pago, 'transaccionId')}`);

    expect(respuesta.body).toMatchObject({
      partes: [
        { parte: 0, cuenta: { id: 'ana', tipo: 'persona' }, sobre: { id: 'pr' }, monto: '6000', notas: 'Su mitad' },
        { parte: 1, cuenta: { id: 'gastos', tipo: 'gasto' }, sobre: { id: 'comida' }, monto: '6000', notas: null },
      ],
    });
  });

  it('un movimiento deshecho dice la fecha en que se deshizo', async () => {
    const { app } = montarApp();
    const { cafeId } = await prepararMovimientos(app);
    await enviar(app, `/transacciones/${cafeId}/reversa`, { fecha: '2025-06-22' });

    const respuesta = await consultar(app, `/transacciones/${cafeId}`);

    expect(respuesta.body).toMatchObject({ deshecha: true, deshechaEn: '2025-06-22' });
  });

  it('un movimiento sin deshacer trae deshechaEn en null', async () => {
    const { app } = montarApp();
    const { cafeId } = await prepararMovimientos(app);

    const respuesta = await consultar(app, `/transacciones/${cafeId}`);

    expect(respuesta.body).toMatchObject({ deshecha: false, deshechaEn: null });
  });

  it('responde 404 si la transacción no existe', async () => {
    const { app } = montarApp();
    const respuesta = await consultar(app, '/transacciones/tx-99');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toMatchObject({ codigo: 'TRANSACCION_NO_ENCONTRADA' });
  });
});

describe('GET /movimientos-entre-sobres/:grupoId', () => {
  it('da el detalle de una asignación con sus dos líneas', async () => {
    const { app } = montarApp();
    const { grupoId } = await prepararMovimientos(app);

    const respuesta = await consultar(app, `/movimientos-entre-sobres/${grupoId}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({
      origen: 'sobres',
      id: grupoId,
      clase: 'asignacion',
    });
    const sobres = z.object({ sobres: z.array(fila) }).parse(respuesta.body).sobres;
    expect(sobres.find((linea) => linea['sobreId'] === 'pr')).toMatchObject({ monto: '-500000' });
    expect(sobres.find((linea) => linea['sobreId'] === 'comida')).toMatchObject({ monto: '500000' });
  });

  it('responde 404 si el movimiento entre sobres no existe', async () => {
    const { app } = montarApp();
    const respuesta = await consultar(app, '/movimientos-entre-sobres/nada');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toMatchObject({ codigo: 'MOVIMIENTO_ENTRE_SOBRES_NO_ENCONTRADO' });
  });
});
