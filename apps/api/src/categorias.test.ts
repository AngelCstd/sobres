import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { cerrarJunioYAbrirJulio, enviar, filas, montarApp, texto } from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

function consultar({ app }: Montado, ruta: string) {
  return request(app).get(ruta).set('Authorization', 'Bearer token-valido');
}

const gastoEnGastosLibres = {
  cuentaOrigenId: 'debito',
  sobreId: 'comida',
  montoCentavos: '3500',
  fecha: '2025-06-20',
  descripcion: 'Oxxo',
};

async function crearCategoria(montado: Montado, nombre: string): Promise<string> {
  const respuesta = await enviar(montado.app, '/categorias', { nombre });
  return texto(respuesta, 'id');
}

describe('POST /categorias', () => {
  it('crea una categoría de gasto que no es de sistema', async () => {
    const montado = montarApp();
    const respuesta = await enviar(montado.app, '/categorias', { nombre: 'Chucherías' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ tipo: 'gasto' });
  });

  it('guarda el color de la paleta y el ícono, y GET /categorias los devuelve', async () => {
    const montado = montarApp();
    const respuesta = await enviar(montado.app, '/categorias', { nombre: 'Gatitos', color: 'durazno', icono: '🐱' });

    expect(respuesta.status).toBe(201);
    expect(filas(await consultar(montado, '/categorias?periodoId=junio'))).toContainEqual(
      expect.objectContaining({ id: texto(respuesta, 'id'), color: 'durazno', icono: '🐱' }),
    );
  });

  it.each([
    ['un color en hex', { color: '#ff0000' }],
    ['un color fuera de la paleta', { color: 'verde' }],
    ['un ícono de texto', { icono: 'gato' }],
    ['dos emojis como ícono', { icono: '🐱🐶' }],
  ])('rechaza una categoría con %s con 400 y no la crea', async (_caso, estilo) => {
    const montado = montarApp();
    const respuesta = await enviar(montado.app, '/categorias', { nombre: 'Gatitos', ...estilo });

    expect(respuesta.status).toBe(400);
    expect(filas(await consultar(montado, '/categorias?periodoId=junio'))).not.toContainEqual(
      expect.objectContaining({ nombre: 'Gatitos' }),
    );
  });

  it('un nombre de categoría repetido responde 409 NOMBRE_REPETIDO', async () => {
    const montado = montarApp();
    await crearCategoria(montado, 'Chucherías');
    const respuesta = await enviar(montado.app, '/categorias', { nombre: 'Chucherías' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'NOMBRE_REPETIDO' });
  });
});

describe('POST /gastos con categoría', () => {
  it('un gasto con categoría la carga a esa categoría y sigue saliendo del sobre elegido', async () => {
    const montado = montarApp();
    const chucherias = await crearCategoria(montado, 'Chucherías');
    const respuesta = await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, categoriaId: chucherias });

    expect(respuesta.status).toBe(201);
    expect(montado.memoria.guardadas[0]).toMatchObject({
      movimientos: [
        { cuentaId: 'debito', monto: -3_500n },
        { cuentaId: chucherias, monto: 3_500n },
      ],
      movimientosPresupuesto: [{ sobreId: 'comida', monto: -3_500n, clase: 'gasto' }],
    });
  });

  it('un gasto sin categoría cae en Gastos, la categoría por defecto', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/gastos', gastoEnGastosLibres);

    expect(montado.memoria.guardadas[0]?.movimientos).toContainEqual({ cuentaId: 'gastos', monto: 3_500n, parte: 0 });
  });

  it('una categoría que no es cuenta de gasto responde 422 y no guarda nada', async () => {
    const montado = montarApp();
    const respuesta = await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, categoriaId: 'sueldo' });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'CUENTA_NO_ES_CATEGORIA_DE_GASTO' });
    expect(montado.memoria.guardadas).toHaveLength(0);
  });

  it('una categoría de otro usuario responde 404', async () => {
    const montado = montarApp();
    const respuesta = await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, categoriaId: 'debito-ajeno' });

    expect(respuesta.status).toBe(404);
  });
});

describe('GET /categorias', () => {
  it('da lo gastado en el periodo por categoría como texto, en orden y con Gastos al final', async () => {
    const montado = montarApp();
    const chucherias = await crearCategoria(montado, 'Chucherías');
    const cafe = await crearCategoria(montado, 'Café');
    await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, categoriaId: chucherias });
    await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, montoCentavos: '1500', categoriaId: chucherias });
    await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, montoCentavos: '6000', categoriaId: cafe });
    await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, montoCentavos: '900' });
    await cerrarJunioYAbrirJulio(montado.app, { comida: 'pasar_al_siguiente_periodo' });
    await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, fecha: '2025-07-20', categoriaId: chucherias });

    const respuesta = await consultar(montado, '/categorias?periodoId=junio');

    expect(respuesta.status).toBe(200);
    expect(filas(respuesta)).toEqual([
      { id: cafe, nombre: 'Café', sinCategoria: false, color: null, icono: null, archivada: false, gastado: '6000' },
      { id: chucherias, nombre: 'Chucherías', sinCategoria: false, color: null, icono: null, archivada: false, gastado: '5000' },
      { id: 'gastos', nombre: 'gastos', sinCategoria: true, color: null, icono: null, archivada: false, gastado: '900' },
    ]);
  });

  it('revertir un gasto con categoría lo resta de esa categoría', async () => {
    const montado = montarApp();
    const chucherias = await crearCategoria(montado, 'Chucherías');
    const gasto = await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, categoriaId: chucherias });
    await enviar(montado.app, `/transacciones/${texto(gasto, 'transaccionId')}/reversa`, { fecha: '2025-06-21' });

    const respuesta = await consultar(montado, '/categorias?periodoId=junio');

    expect(filas(respuesta)).toContainEqual({
      id: chucherias,
      nombre: 'Chucherías',
      sinCategoria: false,
      color: null,
      icono: null,
      archivada: false,
      gastado: '0',
    });
  });

  it('un periodo que no existe responde 404', async () => {
    const respuesta = await consultar(montarApp(), '/categorias?periodoId=no-existe');

    expect(respuesta.status).toBe(404);
  });
});

describe('notas en los movimientos', () => {
  it('las notas del gasto se ven en los movimientos de la cuenta y del sobre', async () => {
    const montado = montarApp();
    const notas = '2 Gansitos, 1 Coca 600 ml, chicles';
    await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, notas });

    const deLaCuenta = filas(await consultar(montado, '/cuentas/debito/movimientos'));
    const delSobre = filas(await consultar(montado, '/sobres/comida/movimientos'));

    expect(deLaCuenta[0]).toMatchObject({ descripcion: 'Oxxo', notas });
    expect(delSobre[0]).toMatchObject({ descripcion: 'Oxxo', notas });
  });

  it('sin notas, o con notas en blanco, quedan vacías', async () => {
    const montado = montarApp();
    await enviar(montado.app, '/gastos', gastoEnGastosLibres);
    await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, notas: '   ' });

    expect(montado.memoria.guardadas.map((operacion) => operacion.notas)).toEqual([null, null]);
  });

  it('notas de más de 2000 caracteres responden 400 y no guardan nada', async () => {
    const montado = montarApp();
    const respuesta = await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, notas: 'a'.repeat(2001) });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toMatchObject({ campos: ['notas'] });
    expect(montado.memoria.guardadas).toHaveLength(0);
  });

  it('un ingreso, una transferencia y un préstamo también aceptan notas', async () => {
    const montado = montarApp();
    const comun = { montoCentavos: '1000', fecha: '2025-06-20', descripcion: 'Con notas', notas: 'detalle' };
    await enviar(montado.app, '/ingresos', { ...comun, fuenteId: 'sueldo', cuentaDestinoId: 'debito' });
    await enviar(montado.app, '/transferencias', { ...comun, cuentaOrigenId: 'debito', cuentaDestinoId: 'efectivo' });
    await enviar(montado.app, '/prestamos', {
      ...comun,
      cuentaOrigenId: 'debito',
      cuentaPersonaId: 'ana',
      sobreOrigenId: 'pr',
    });

    expect(montado.memoria.guardadas.map((operacion) => operacion.notas)).toEqual(['detalle', 'detalle', 'detalle']);
  });

  it('la reversa guarda sus propias notas', async () => {
    const montado = montarApp();
    const gasto = await enviar(montado.app, '/gastos', { ...gastoEnGastosLibres, notas: 'del ticket' });
    await enviar(montado.app, `/transacciones/${texto(gasto, 'transaccionId')}/reversa`, {
      fecha: '2025-06-21',
      notas: 'Me lo cobraron doble',
    });

    expect(montado.memoria.guardadas[1]?.notas).toBe('Me lo cobraron doble');
  });
});
