import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { crearApp } from './app.js';
import { cerrarJunioYAbrirJulio, enviar, montarApp, saldoDeSobre } from './pruebas/escenario-http.js';

type Montado = ReturnType<typeof montarApp>;

async function prepararJunio({ app }: Montado, gastoDeComida: string) {
  await enviar(app, '/ingresos', {
    fuenteId: 'sueldo',
    cuentaDestinoId: 'debito',
    montoCentavos: '1000000',
    fecha: '2025-06-15',
    descripcion: 'Quincena',
  });
  await enviar(app, '/asignaciones', { sobreId: 'comida', montoCentavos: '400000', fecha: '2025-06-15' });
  await enviar(app, '/asignaciones', { sobreId: 'gatitos', montoCentavos: '100000', fecha: '2025-06-15' });
  await enviar(app, '/gastos', {
    cuentaOrigenId: 'tarjeta',
    sobreId: 'comida',
    montoCentavos: gastoDeComida,
    fecha: '2025-06-20',
    descripcion: 'Súper',
  });
}

function cerrar(app: Montado['app'], periodoId: string, cuerpo: object = {}) {
  return enviar(app, `/periodos/${periodoId}/cierre`, cuerpo);
}

describe('POST /periodos/:id/cierre', () => {
  it('lo que sobró en Comida regresa a Por repartir y el periodo queda cerrado', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    const respuesta = await cerrar(montado.app, 'junio');

    expect(respuesta.status).toBe(200);
    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(0n);
    expect(saldoDeSobre(montado.memoria, 'pr')).toBe(750_000n);
    expect(montado.memoria.periodoCerrado('junio')).toBe(true);
  });

  it('el ahorro y el Pago de tarjeta no se tocan al cerrar', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    await cerrar(montado.app, 'junio');

    expect(saldoDeSobre(montado.memoria, 'gatitos')).toBe(100_000n);
    expect(saldoDeSobre(montado.memoria, 'pago-tarjeta')).toBe(150_000n);
  });

  it('un sobre en negativo sin decisión responde 422 con el sobre, y el periodo sigue abierto', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '450000');
    const respuesta = await cerrar(montado.app, 'junio');

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'FALTA_DECISION_DE_NEGATIVO', sobreId: 'comida' });
    expect(montado.memoria.periodoCerrado('junio')).toBe(false);
  });

  it('un negativo que se cubre con Por repartir deja el sobre en cero', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '450000');
    await cerrar(montado.app, 'junio', { decisiones: { comida: 'cubrir_con_por_repartir' } });

    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(0n);
    expect(saldoDeSobre(montado.memoria, 'pr')).toBe(450_000n);
  });

  it('un negativo que pasa al siguiente periodo sigue en negativo al cerrar julio', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '450000');
    const julioId = await cerrarJunioYAbrirJulio(montado.app, { comida: 'pasar_al_siguiente_periodo' });
    const julio = await cerrar(montado.app, julioId);

    expect(saldoDeSobre(montado.memoria, 'comida')).toBe(-50_000n);
    expect(julio.body).toMatchObject({ codigo: 'FALTA_DECISION_DE_NEGATIVO', sobreId: 'comida' });
  });

  it('después de cerrar junio y abrir julio, un gasto con fecha de junio entra a julio como captura tardía', async () => {
    const montado = montarApp();
    const julioId = await cerrarJunioYAbrirJulio(montado.app);
    const respuesta = await enviar(montado.app, '/gastos', {
      cuentaOrigenId: 'debito',
      sobreId: 'comida',
      montoCentavos: '100',
      fecha: '2025-06-30',
      descripcion: 'Tarde',
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ periodoId: julioId, capturaTardia: true });
    expect(montado.memoria.guardadas[0]?.fecha).toBe('2025-06-30');
    expect(montado.memoria.presupuesto.find((movimiento) => movimiento.sobreId === 'comida')?.periodoId).toBe(julioId);
  });

  it('cerrar junio abre julio pegado, del 15 de julio al 14 de agosto según el día de pago', async () => {
    const montado = montarApp();
    const respuesta = await cerrar(montado.app, 'junio');

    expect(respuesta.body).toMatchObject({
      siguientePeriodo: { inicia: '2025-07-15', termina: '2025-08-14', cerrado: false },
    });
    const lista = await request(montado.app).get('/periodos').set('Authorization', 'Bearer token-valido');
    expect(lista.body).toContainEqual(expect.objectContaining({ inicia: '2025-07-15', nombre: 'Julio 2025', cerrado: false }));
  });

  it('un cierre que no se pudo guardar no abre el siguiente periodo', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '450000');
    await cerrar(montado.app, 'junio');
    const lista = await request(montado.app).get('/periodos').set('Authorization', 'Bearer token-valido');

    expect(lista.body).toHaveLength(2);
  });

  it('si junio se cierra entre elegir el periodo y guardar, el gasto entra a julio como captura tardía', async () => {
    const montado = montarApp();
    const junioAbierto = await montado.memoria.repos.periodos.buscar('usuario-angel', 'junio');
    const julioId = await cerrarJunioYAbrirJulio(montado.app);
    let primeraVez = true;
    const reposConCarrera = {
      ...montado.memoria.repos,
      periodos: {
        ...montado.memoria.repos.periodos,
        buscarQueIncluye: (usuarioId: string, fecha: string) => {
          if (primeraVez && junioAbierto !== null) {
            primeraVez = false;
            return Promise.resolve(junioAbierto);
          }
          return montado.memoria.repos.periodos.buscarQueIncluye(usuarioId, fecha);
        },
      },
    };
    const app = crearApp({ repos: reposConCarrera, verificarToken: () => Promise.resolve('usuario-angel') });
    const respuesta = await enviar(app, '/gastos', {
      cuentaOrigenId: 'debito',
      sobreId: 'comida',
      montoCentavos: '100',
      fecha: '2025-06-30',
      descripcion: 'Justo al cerrar',
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ periodoId: julioId, capturaTardia: true });
    expect(montado.memoria.guardadas).toHaveLength(1);
  });

  it.each([
    ['un periodo ya cerrado', 'mayo', {}, 409, 'PERIODO_YA_CERRADO'],
    ['un periodo que no existe', 'nada', {}, 404, 'PERIODO_NO_ENCONTRADO'],
    ['una decisión que no existe', 'junio', { decisiones: { comida: 'olvidar' } }, 400, 'DATOS_INVALIDOS'],
  ])('rechaza cerrar %s', async (_caso, periodoId, cuerpo, estado, codigo) => {
    const { app } = montarApp();
    const respuesta = await cerrar(app, periodoId, cuerpo);

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toMatchObject({ codigo });
  });
});

describe('POST /periodos/:id/cierre con el siguiente periodo elegido', () => {
  it('crea el siguiente con el fin y el nombre que eligió el front, empezando al día siguiente', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    const respuesta = await cerrar(montado.app, 'junio', { siguiente: { termina: '2025-07-31', nombre: 'Julio corto' } });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({ siguientePeriodo: { inicia: '2025-07-15', termina: '2025-07-31', cerrado: false } });
  });

  it('rechaza un siguiente que no empieza el día después y deja el periodo abierto', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    const respuesta = await cerrar(montado.app, 'junio', { siguiente: { inicia: '2025-07-20', termina: '2025-08-14' } });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'PERIODO_NO_CONTIGUO' });
    expect(montado.memoria.periodoCerrado('junio')).toBe(false);
  });

  it('rechaza un siguiente que termina antes de empezar', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    const respuesta = await cerrar(montado.app, 'junio', { siguiente: { termina: '2025-07-01' } });

    expect(respuesta.status).toBe(422);
    expect(montado.memoria.periodoCerrado('junio')).toBe(false);
  });

  it('acepta cubrir y arrastrar como nombres cortos de las decisiones', async () => {
    const cubierto = montarApp();
    await prepararJunio(cubierto, '450000');
    const arrastrado = montarApp();
    await prepararJunio(arrastrado, '450000');

    expect((await cerrar(cubierto.app, 'junio', { decisiones: { comida: 'cubrir' } })).status).toBe(200);
    expect((await cerrar(arrastrado.app, 'junio', { decisiones: { comida: 'arrastrar' } })).status).toBe(200);
    expect(saldoDeSobre(cubierto.memoria, 'comida')).toBe(0n);
    expect(saldoDeSobre(arrastrado.memoria, 'comida')).toBe(-50_000n);
  });

  it('ignora decisiones de sobres que ya no están en negativo', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    const respuesta = await cerrar(montado.app, 'junio', { decisiones: { comida: 'cubrir' } });

    expect(respuesta.status).toBe(200);
    expect(saldoDeSobre(montado.memoria, 'pr')).toBe(750_000n);
  });

  it('cerrar un periodo que ya estaba cerrado responde 409', async () => {
    const montado = montarApp();
    const respuesta = await cerrar(montado.app, 'mayo');

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'PERIODO_YA_CERRADO' });
  });
});

describe('GET /periodos/:id/cierre/vista-previa', () => {
  function vistaPrevia({ app }: Montado, periodoId: string) {
    return request(app).get(`/periodos/${periodoId}/cierre/vista-previa`).set('Authorization', 'Bearer token-valido');
  }

  it('dice qué sobrante regresa a Por repartir, cómo queda y cuánto se ahorró, sin cerrar nada', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    const respuesta = await vistaPrevia(montado, 'junio');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      periodoId: 'junio',
      sobrantes: [{ sobreId: 'comida', nombre: 'comida', tipo: 'gasto', monto: '250000' }],
      negativos: [],
      porRepartir: '500000',
      porRepartirConSobrantes: '750000',
      ahorraste: '100000',
      siguienteSugerido: { inicia: '2025-07-15', termina: '2025-08-14', nombre: 'Julio 2025' },
    });
    expect(montado.memoria.periodoCerrado('junio')).toBe(false);
  });

  it('lista los sobres en negativo que piden decisión', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '450000');
    const respuesta = await vistaPrevia(montado, 'junio');

    expect(respuesta.body).toMatchObject({
      sobrantes: [],
      negativos: [{ sobreId: 'comida', tipo: 'gasto', monto: '-50000' }],
    });
  });

  it('responde 409 si el periodo ya está cerrado y 404 si no existe', async () => {
    const montado = montarApp();

    expect((await vistaPrevia(montado, 'mayo')).status).toBe(409);
    expect((await vistaPrevia(montado, 'nada')).status).toBe(404);
  });
});

function editar(app: Montado['app'], periodoId: string, cuerpo: object) {
  return request(app).patch(`/periodos/${periodoId}`).set('Authorization', 'Bearer token-valido').send(cuerpo);
}

describe('PATCH /periodos/:id', () => {
  it('cambia el nombre y alarga el fin del periodo abierto', async () => {
    const montado = montarApp();
    const respuesta = await editar(montado.app, 'junio', { nombre: 'Junio largo', termina: '2025-07-20' });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      id: 'junio',
      nombre: 'Junio largo',
      inicia: '2025-06-15',
      termina: '2025-07-20',
      cerrado: false,
    });
  });

  it('al alargar el fin ya se puede registrar en esas fechas nuevas', async () => {
    const montado = montarApp();
    await editar(montado.app, 'junio', { termina: '2025-07-20' });
    const gasto = await enviar(montado.app, '/gastos', {
      cuentaOrigenId: 'debito',
      sobreId: 'comida',
      montoCentavos: '100',
      fecha: '2025-07-18',
      descripcion: 'Tacos',
    });

    expect(gasto.status).toBe(201);
  });

  it('un periodo cerrado no cambia de fechas: responde 409', async () => {
    const montado = montarApp();
    const respuesta = await editar(montado.app, 'mayo', { termina: '2025-06-13' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'PERIODO_YA_CERRADO' });
  });

  it('el inicio no se mueve si deja de seguir al periodo anterior: responde 409', async () => {
    const montado = montarApp();
    const respuesta = await editar(montado.app, 'junio', { inicia: '2025-06-16' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'PERIODO_NO_CONTIGUO' });
  });

  it('acortar el fin y dejar fuera un movimiento responde 409 y no cambia nada', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    const respuesta = await editar(montado.app, 'junio', { termina: '2025-06-18' });
    const periodos = await request(montado.app).get('/periodos').set('Authorization', 'Bearer token-valido');

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toMatchObject({ codigo: 'MOVIMIENTOS_FUERA_DEL_PERIODO' });
    expect(periodos.body).toContainEqual(expect.objectContaining({ id: 'junio', termina: '2025-07-14' }));
  });

  it('un periodo que no existe responde 404', async () => {
    const montado = montarApp();
    const respuesta = await editar(montado.app, 'agosto', { nombre: 'Agosto' });

    expect(respuesta.status).toBe(404);
  });

  it.each([
    ['sin cambios', {}],
    ['un campo de más', { nombre: 'Junio', cerrado: true }],
  ])('responde 400 con %s', async (_caso, cuerpo) => {
    const montado = montarApp();
    expect((await editar(montado.app, 'junio', cuerpo)).status).toBe(400);
  });
});

describe('PATCH /periodos/:id con una fecha que no existe', () => {
  it('responde 422 FECHA_INVALIDA', async () => {
    const montado = montarApp();
    const respuesta = await editar(montado.app, 'junio', { termina: '2025-13-01' });

    expect(respuesta.status).toBe(422);
    expect(respuesta.body).toMatchObject({ codigo: 'FECHA_INVALIDA' });
  });
});

describe('GET /periodos/ahorro', () => {
  it('da lo ahorrado en cada periodo y el acumulado, del más antiguo al más reciente', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    await cerrarJunioYAbrirJulio(montado.app);
    await enviar(montado.app, '/asignaciones', { sobreId: 'gatitos', montoCentavos: '50000', fecha: '2025-07-16' });

    const respuesta = await request(montado.app).get('/periodos/ahorro').set('Authorization', 'Bearer token-valido');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([
      expect.objectContaining({ id: 'mayo', ahorrado: '0', acumulado: '0' }),
      expect.objectContaining({ id: 'junio', cerrado: true, ahorrado: '100000', acumulado: '100000' }),
      expect.objectContaining({ cerrado: false, ahorrado: '50000', acumulado: '150000' }),
    ]);
  });

  it('lo que se gasta del sobre de ahorro baja lo ahorrado del periodo', async () => {
    const montado = montarApp();
    await prepararJunio(montado, '150000');
    await enviar(montado.app, '/gastos', {
      cuentaOrigenId: 'debito',
      sobreId: 'gatitos',
      montoCentavos: '30000',
      fecha: '2025-06-21',
      descripcion: 'Veterinario',
    });

    const respuesta = await request(montado.app).get('/periodos/ahorro').set('Authorization', 'Bearer token-valido');

    expect(respuesta.body).toContainEqual(expect.objectContaining({ id: 'junio', ahorrado: '70000', acumulado: '70000' }));
  });
});
