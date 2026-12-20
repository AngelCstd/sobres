import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { codigoDeError, conectar, crearUsuarioDePrueba, type UsuarioDePrueba } from './conexion-de-pruebas.js';

let cliente: pg.Client;
let usuario: UsuarioDePrueba;
let otro: UsuarioDePrueba;

beforeAll(async () => {
  cliente = await conectar();
  usuario = await crearUsuarioDePrueba(cliente);
  otro = await crearUsuarioDePrueba(cliente);
});

afterAll(async () => {
  await cliente.end();
});

async function enTransaccion(trabajo: () => Promise<void>): Promise<void> {
  await cliente.query('BEGIN');
  try {
    await trabajo();
    await cliente.query('COMMIT');
  } catch (error: unknown) {
    await cliente.query('ROLLBACK');
    throw error;
  }
}

async function nuevaTransaccion(dueno: UsuarioDePrueba, clase = 'gasto', periodoId = dueno.periodoAbierto): Promise<string> {
  const resultado = await cliente.query<{ id: string }>(
    "INSERT INTO transacciones (usuario_id, fecha, descripcion, clase, periodo_id) VALUES ($1, '2025-06-20', 'Prueba', $2, $3) RETURNING id",
    [dueno.id, clase, periodoId],
  );
  return resultado.rows[0]?.id ?? '';
}

async function movimiento(dueno: UsuarioDePrueba, transaccionId: string, cuentaId: string, monto: bigint): Promise<void> {
  await cliente.query(
    'INSERT INTO movimientos (usuario_id, transaccion_id, cuenta_id, monto_centavos) VALUES ($1, $2, $3, $4)',
    [dueno.id, transaccionId, cuentaId, monto.toString()],
  );
}

async function gastoBalanceado(dueno: UsuarioDePrueba): Promise<string> {
  let transaccionId = '';
  await enTransaccion(async () => {
    transaccionId = await nuevaTransaccion(dueno);
    await movimiento(dueno, transaccionId, dueno.tarjeta, -25_000n);
    await movimiento(dueno, transaccionId, dueno.gastos, 25_000n);
  });
  return transaccionId;
}

describe('capa dinero en la base', () => {
  it('acepta una transacción de dos movimientos que suman cero', async () => {
    expect(await codigoDeError(gastoBalanceado(usuario))).toBeNull();
  });

  it('rechaza al confirmar una transacción cuyos movimientos no suman cero', async () => {
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario);
      await movimiento(usuario, id, usuario.debito, -25_000n);
      await movimiento(usuario, id, usuario.gastos, 24_999n);
    });
    expect(await codigoDeError(intento)).toBe('P0102');
  });

  it('rechaza una transacción con un solo movimiento', async () => {
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario);
      await movimiento(usuario, id, usuario.debito, -25_000n);
    });
    expect(await codigoDeError(intento)).toBe('P0101');
  });

  it('rechaza una transacción sin movimientos', async () => {
    const intento = enTransaccion(async () => {
      await nuevaTransaccion(usuario);
    });
    expect(await codigoDeError(intento)).toBe('P0101');
  });

  it('rechaza una cuenta en otra moneda que no sea pesos', async () => {
    const intento = cliente.query(
      "INSERT INTO cuentas (usuario_id, nombre, tipo, moneda) VALUES ($1, 'Dólares', 'efectivo', 'USD')",
      [usuario.id],
    );
    expect(await codigoDeError(intento)).toBe('23514');
  });

  it('rechaza un movimiento que usa la cuenta de otro usuario', async () => {
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario);
      await movimiento(usuario, id, otro.debito, -100n);
    });
    expect(await codigoDeError(intento)).toBe('P0104');
  });

  it('rechaza un movimiento de monto cero', async () => {
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario);
      await movimiento(usuario, id, usuario.debito, 0n);
    });
    expect(await codigoDeError(intento)).toBe('23514');
  });

  it('rechaza editar o borrar un movimiento ya guardado', async () => {
    const id = await gastoBalanceado(usuario);
    expect(
      await codigoDeError(cliente.query('UPDATE movimientos SET monto_centavos = 1 WHERE transaccion_id = $1', [id])),
    ).toBe('P0105');
    expect(await codigoDeError(cliente.query('DELETE FROM movimientos WHERE transaccion_id = $1', [id]))).toBe('P0105');
  });

  it('permite corregir la descripción de una transacción pero no su fecha', async () => {
    const id = await gastoBalanceado(usuario);
    expect(await codigoDeError(cliente.query("UPDATE transacciones SET descripcion = 'Súper' WHERE id = $1", [id]))).toBeNull();
    expect(
      await codigoDeError(cliente.query("UPDATE transacciones SET fecha = '2025-06-21' WHERE id = $1", [id])),
    ).toBe('P0106');
  });

  it('permite agregar o corregir las notas de una transacción', async () => {
    const id = await gastoBalanceado(usuario);
    expect(
      await codigoDeError(cliente.query("UPDATE transacciones SET notas = '2 Gansitos y una Coca' WHERE id = $1", [id])),
    ).toBeNull();
  });

  it('rechaza notas vacías o de más de 2000 caracteres', async () => {
    const id = await gastoBalanceado(usuario);
    expect(await codigoDeError(cliente.query("UPDATE transacciones SET notas = '' WHERE id = $1", [id]))).toBe('23514');
    expect(
      await codigoDeError(cliente.query('UPDATE transacciones SET notas = $2 WHERE id = $1', [id, 'a'.repeat(2001)])),
    ).toBe('23514');
  });

  it('una reversa debe apuntar a la transacción que corrige', async () => {
    expect(await codigoDeError(nuevaTransaccion(usuario, 'reversa'))).toBe('23514');
  });
});

describe('capa presupuesto en la base', () => {
  async function lineaDePresupuesto(
    periodoId: string,
    sobreId: string,
    monto: bigint,
    grupoId: string,
    transaccionId: string | null = null,
  ): Promise<void> {
    await cliente.query(
      "INSERT INTO movimientos_presupuesto (usuario_id, periodo_id, sobre_id, grupo_id, transaccion_id, monto_centavos, clase, fecha) VALUES ($1, $2, $3, $4, $5, $6, $7, '2025-06-20')",
      [usuario.id, periodoId, sobreId, grupoId, transaccionId, monto.toString(), transaccionId === null ? 'asignacion' : 'gasto'],
    );
  }

  async function movimientoDePresupuesto(periodoId: string, sobreId: string, monto: bigint): Promise<void> {
    const grupoId = randomUUID();
    await enTransaccion(async () => {
      await lineaDePresupuesto(periodoId, usuario.porRepartir, -monto, grupoId);
      await lineaDePresupuesto(periodoId, sobreId, monto, grupoId);
    });
  }

  it('rechaza al confirmar movimientos entre sobres que no suman cero', async () => {
    const grupoId = randomUUID();
    const intento = enTransaccion(async () => {
      await lineaDePresupuesto(usuario.periodoAbierto, usuario.porRepartir, -10_000n, grupoId);
      await lineaDePresupuesto(usuario.periodoAbierto, usuario.comida, 9_000n, grupoId);
    });
    expect(await codigoDeError(intento)).toBe('P0208');
  });

  it('rechaza al confirmar un gasto con débito que no sale de ningún sobre', async () => {
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario);
      await movimiento(usuario, id, usuario.debito, -25_000n);
      await movimiento(usuario, id, usuario.gastos, 25_000n);
    });
    expect(await codigoDeError(intento)).toBe('P0207');
  });

  it('acepta un gasto con débito cuando el sobre baja lo mismo que el débito', async () => {
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario);
      await movimiento(usuario, id, usuario.debito, -25_000n);
      await movimiento(usuario, id, usuario.gastos, 25_000n);
      await lineaDePresupuesto(usuario.periodoAbierto, usuario.comida, -25_000n, id, id);
    });
    expect(await codigoDeError(intento)).toBeNull();
  });

  async function usuarioSinPeriodos(): Promise<string> {
    const id = randomUUID();
    await cliente.query('INSERT INTO auth.users (id) VALUES ($1)', [id]);
    await cliente.query('INSERT INTO perfiles (id) VALUES ($1)', [id]);
    return id;
  }

  function periodoDe(usuarioId: string, inicia: string, termina: string, cerrado = false): Promise<unknown> {
    return cliente.query(
      `INSERT INTO periodos (usuario_id, nombre, inicia, termina, cerrado_en) VALUES ($1, 'Prueba', $2, $3, ${cerrado ? 'now()' : 'NULL'})`,
      [usuarioId, inicia, termina],
    );
  }

  it('rechaza abrir un segundo periodo mientras otro del mismo usuario sigue abierto', async () => {
    const id = await usuarioSinPeriodos();
    await periodoDe(id, '2031-01-01', '2031-01-31');
    expect(await codigoDeError(periodoDe(id, '2031-02-01', '2031-02-28'))).toBe('23505');
  });

  it('acepta un periodo que empieza justo el día después del último', async () => {
    const id = await usuarioSinPeriodos();
    await periodoDe(id, '2031-01-01', '2031-01-31', true);
    expect(await codigoDeError(periodoDe(id, '2031-02-01', '2031-02-28'))).toBeNull();
  });

  it.each([
    ['deja un hueco de días', '2031-02-05', '2031-02-28'],
    ['se encima con el último', '2031-01-20', '2031-02-28'],
    ['queda antes del último', '2030-12-01', '2030-12-31'],
  ])('rechaza un periodo que %s', async (_caso, inicia, termina) => {
    const id = await usuarioSinPeriodos();
    await periodoDe(id, '2031-01-01', '2031-01-31', true);
    expect(await codigoDeError(periodoDe(id, inicia, termina))).toBe('P0209');
  });

  it('cerrar un periodo espera a que termine un movimiento en curso de ese mismo periodo', async () => {
    const periodo = usuario.periodoAbierto;
    const otraConexion = await conectar();
    try {
      await cliente.query('BEGIN');
      await lineaDePresupuesto(periodo, usuario.porRepartir, -1_000n, randomUUID());
      await otraConexion.query("SET lock_timeout = '300ms'");
      const intento = otraConexion.query('UPDATE periodos SET cerrado_en = now() WHERE id = $1', [periodo]);
      expect(await codigoDeError(intento)).toBe('55P03');
    } finally {
      await cliente.query('ROLLBACK');
      await otraConexion.end();
    }
  });

  it('cada usuario tiene una sola cuenta de sistema por tipo', async () => {
    await cliente.query("INSERT INTO cuentas (usuario_id, nombre, tipo, es_sistema) VALUES ($1, 'Capital', 'capital', true)", [
      usuario.id,
    ]);
    const intento = cliente.query(
      "INSERT INTO cuentas (usuario_id, nombre, tipo, es_sistema) VALUES ($1, 'Capital 2', 'capital', true)",
      [usuario.id],
    );
    expect(await codigoDeError(intento)).toBe('23505');
  });

  it('el día de pago debe estar entre 1 y 31', async () => {
    const intento = cliente.query('UPDATE perfiles SET dia_de_pago = 32 WHERE id = $1', [usuario.id]);
    expect(await codigoDeError(intento)).toBe('23514');
  });

  it('acepta un movimiento de presupuesto en un periodo abierto', async () => {
    expect(await codigoDeError(movimientoDePresupuesto(usuario.periodoAbierto, usuario.comida, 10_000n))).toBeNull();
  });

  it('rechaza registrar presupuesto en un periodo cerrado', async () => {
    expect(await codigoDeError(movimientoDePresupuesto(usuario.periodoCerrado, usuario.comida, 10_000n))).toBe('P0203');
  });

  it('rechaza usar el sobre de otro usuario', async () => {
    expect(await codigoDeError(movimientoDePresupuesto(usuario.periodoAbierto, otro.comida, 10_000n))).toBe('P0202');
  });

  it('rechaza editar un movimiento de presupuesto', async () => {
    await movimientoDePresupuesto(usuario.periodoAbierto, usuario.comida, 5_000n);
    expect(
      await codigoDeError(
        cliente.query('UPDATE movimientos_presupuesto SET monto_centavos = 1 WHERE usuario_id = $1', [usuario.id]),
      ),
    ).toBe('P0204');
  });

  it('rechaza un periodo que termina antes de empezar', async () => {
    const id = await usuarioSinPeriodos();
    expect(await codigoDeError(periodoDe(id, '2030-02-10', '2030-02-01'))).toBe('23514');
  });

  it('un periodo cerrado no cambia de fechas ni se reabre', async () => {
    expect(
      await codigoDeError(cliente.query("UPDATE periodos SET termina = '2025-06-13' WHERE id = $1", [usuario.periodoCerrado])),
    ).toBe('P0205');
    expect(
      await codigoDeError(cliente.query('UPDATE periodos SET cerrado_en = NULL WHERE id = $1', [usuario.periodoCerrado])),
    ).toBe('P0205');
  });

  it('cada usuario tiene un solo Por repartir', async () => {
    const intento = cliente.query("INSERT INTO sobres (usuario_id, nombre, tipo) VALUES ($1, 'Otro', 'por_repartir')", [
      usuario.id,
    ]);
    expect(await codigoDeError(intento)).toBe('23505');
  });

  it('un Pago de tarjeta debe apuntar a una tarjeta del mismo usuario', async () => {
    const ajena = cliente.query(
      "INSERT INTO sobres (usuario_id, nombre, tipo, cuenta_tarjeta_id) VALUES ($1, 'Pago ajeno', 'pago_tarjeta', $2)",
      [usuario.id, otro.tarjeta],
    );
    expect(await codigoDeError(ajena)).toBe('P0201');
    const sinTarjeta = cliente.query("INSERT INTO sobres (usuario_id, nombre, tipo) VALUES ($1, 'Pago suelto', 'pago_tarjeta')", [
      usuario.id,
    ]);
    expect(await codigoDeError(sinTarjeta)).toBe('23514');
  });
});

describe('seguridad por usuario (RLS)', () => {
  async function comoUsuario<T>(usuarioId: string, consulta: () => Promise<T>): Promise<T> {
    await cliente.query('BEGIN');
    try {
      await cliente.query('SET LOCAL ROLE authenticated');
      await cliente.query("SELECT set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: usuarioId })]);
      return await consulta();
    } finally {
      await cliente.query('ROLLBACK');
    }
  }

  it('un usuario solo ve sus propias cuentas', async () => {
    const duenos = await comoUsuario(usuario.id, async () => {
      const resultado = await cliente.query<{ usuario_id: string }>('SELECT DISTINCT usuario_id FROM cuentas');
      return resultado.rows.map((fila) => fila.usuario_id);
    });
    expect(duenos).toEqual([usuario.id]);
  });

  it('un usuario autenticado no puede insertar movimientos de presupuesto directamente', async () => {
    const intento = comoUsuario(usuario.id, () =>
      cliente.query(
        "INSERT INTO movimientos_presupuesto (usuario_id, periodo_id, sobre_id, grupo_id, monto_centavos, clase, fecha) VALUES ($1, $2, $3, gen_random_uuid(), 100, 'asignacion', '2025-06-20')",
        [usuario.id, usuario.periodoAbierto, usuario.comida],
      ),
    );
    expect(await codigoDeError(intento)).toBe('42501');
  });

  it('un usuario autenticado no puede cerrar un periodo desde fuera de la API', async () => {
    const intento = comoUsuario(usuario.id, () =>
      cliente.query('UPDATE periodos SET cerrado_en = now() WHERE id = $1', [usuario.periodoAbierto]),
    );
    expect(await codigoDeError(intento)).toBe('42501');
  });

  it('un usuario autenticado no puede cambiar el tipo de su cuenta', async () => {
    const intento = comoUsuario(usuario.id, () =>
      cliente.query("UPDATE cuentas SET tipo = 'ingreso' WHERE id = $1", [usuario.debito]),
    );
    expect(await codigoDeError(intento)).toBe('42501');
  });

  it('en la vista de cuadre, un usuario autenticado solo ve su propio renglón', async () => {
    const duenos = await comoUsuario(usuario.id, async () => {
      const resultado = await cliente.query<{ usuario_id: string }>('SELECT usuario_id FROM descuadre_por_usuario');
      return resultado.rows.map((fila) => fila.usuario_id);
    });
    expect(duenos).toEqual([usuario.id]);
  });

  it('un usuario no puede crear una cuenta a nombre de otro', async () => {
    const intento = comoUsuario(usuario.id, () =>
      cliente.query("INSERT INTO cuentas (usuario_id, nombre, tipo) VALUES ($1, 'Intrusa', 'efectivo')", [otro.id]),
    );
    expect(await codigoDeError(intento)).toBe('42501');
  });
});

describe('blindaje de reversas, nombres y archivado', () => {
  async function reversaDe(dueno: UsuarioDePrueba, originalId: string, montos: readonly [string, bigint][]): Promise<void> {
    await enTransaccion(async () => {
      const resultado = await cliente.query<{ id: string }>(
        "INSERT INTO transacciones (usuario_id, fecha, descripcion, clase, revierte_id, periodo_id) VALUES ($1, '2025-06-21', 'Reversa', 'reversa', $2, $3) RETURNING id",
        [dueno.id, originalId, dueno.periodoAbierto],
      );
      const id = resultado.rows[0]?.id ?? '';
      for (const [cuentaId, monto] of montos) {
        await movimiento(dueno, id, cuentaId, monto);
      }
    });
  }

  it('acepta una reversa que es el espejo exacto de la original', async () => {
    const original = await gastoBalanceado(usuario);
    expect(
      await codigoDeError(
        reversaDe(usuario, original, [
          [usuario.tarjeta, 25_000n],
          [usuario.gastos, -25_000n],
        ]),
      ),
    ).toBeNull();
  });

  it('rechaza una reversa que no devuelve los mismos montos a las mismas cuentas', async () => {
    const original = await gastoBalanceado(usuario);
    const intento = reversaDe(usuario, original, [
      [usuario.tarjeta, 20_000n],
      [usuario.gastos, -20_000n],
    ]);
    expect(await codigoDeError(intento)).toBe('P0108');
  });

  it('rechaza una reversa que apunta a la transacción de otro usuario', async () => {
    const ajena = await gastoBalanceado(otro);
    const intento = reversaDe(usuario, ajena, [
      [usuario.tarjeta, 25_000n],
      [usuario.gastos, -25_000n],
    ]);
    expect(await codigoDeError(intento)).toBe('P0107');
  });

  it('rechaza un movimiento entre sobres que dice venir de una transacción', async () => {
    const transaccionId = await gastoBalanceado(usuario);
    const intento = cliente.query(
      "INSERT INTO movimientos_presupuesto (usuario_id, periodo_id, sobre_id, grupo_id, transaccion_id, monto_centavos, clase, fecha) VALUES ($1, $2, $3, gen_random_uuid(), $4, 100, 'asignacion', '2025-06-20')",
      [usuario.id, usuario.periodoAbierto, usuario.comida, transaccionId],
    );
    expect(await codigoDeError(intento)).toBe('23514');
  });

  it('rechaza dos cuentas cuyo nombre solo cambia en mayúsculas o espacios', async () => {
    await cliente.query("INSERT INTO cuentas (usuario_id, nombre, tipo) VALUES ($1, 'Ahorro BBVA', 'efectivo')", [usuario.id]);
    const intento = cliente.query("INSERT INTO cuentas (usuario_id, nombre, tipo) VALUES ($1, ' ahorro bbva ', 'efectivo')", [
      usuario.id,
    ]);
    expect(await codigoDeError(intento)).toBe('23505');
  });

  it('rechaza un sobre con nombre vacío', async () => {
    const intento = cliente.query("INSERT INTO sobres (usuario_id, nombre, tipo) VALUES ($1, '   ', 'gasto')", [usuario.id]);
    expect(await codigoDeError(intento)).toBe('23514');
  });

  it('rechaza archivar una cuenta con saldo y acepta archivarla en cero', async () => {
    const conSaldo = await codigoDeError(cliente.query('UPDATE cuentas SET archivada_en = now() WHERE id = $1', [usuario.tarjeta]));
    const vacia = await cliente.query<{ id: string }>(
      "INSERT INTO cuentas (usuario_id, nombre, tipo) VALUES ($1, 'Vacía', 'efectivo') RETURNING id",
      [usuario.id],
    );
    const enCero = await codigoDeError(
      cliente.query('UPDATE cuentas SET archivada_en = now() WHERE id = $1', [vacia.rows[0]?.id ?? '']),
    );
    expect([conSaldo, enCero]).toEqual(['P0109', null]);
  });

  it('una cuenta archivada no recibe movimientos nuevos', async () => {
    const vieja = await cliente.query<{ id: string }>(
      "INSERT INTO cuentas (usuario_id, nombre, tipo, archivada_en) VALUES ($1, 'Vieja', 'efectivo', now()) RETURNING id",
      [usuario.id],
    );
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario, 'transferencia');
      await movimiento(usuario, id, usuario.tarjeta, -100n);
      await movimiento(usuario, id, vieja.rows[0]?.id ?? '', 100n);
    });
    expect(await codigoDeError(intento)).toBe('P0110');
  });

  it('rechaza archivar un sobre con saldo', async () => {
    const grupoId = randomUUID();
    await enTransaccion(async () => {
      for (const [sobreId, monto] of [
        [usuario.porRepartir, -500n],
        [usuario.comida, 500n],
      ] as const) {
        await cliente.query(
          "INSERT INTO movimientos_presupuesto (usuario_id, periodo_id, sobre_id, grupo_id, monto_centavos, clase, fecha) VALUES ($1, $2, $3, $4, $5, 'asignacion', '2025-06-20')",
          [usuario.id, usuario.periodoAbierto, sobreId, grupoId, monto.toString()],
        );
      }
    });
    const intento = cliente.query('UPDATE sobres SET archivado_en = now() WHERE id = $1', [usuario.comida]);
    expect(await codigoDeError(intento)).toBe('P0210');
  });

  it('una clave de idempotencia de presupuesto no se repite en el mismo sobre', async () => {
    const insertar = () =>
      enTransaccion(async () => {
        const grupoId = randomUUID();
        for (const [sobreId, monto] of [
          [usuario.porRepartir, -300n],
          [usuario.comida, 300n],
        ] as const) {
          await cliente.query(
            "INSERT INTO movimientos_presupuesto (usuario_id, periodo_id, sobre_id, grupo_id, monto_centavos, clase, fecha, clave_idempotencia) VALUES ($1, $2, $3, $4, $5, 'asignacion', '2025-06-20', 'doble-clic')",
            [usuario.id, usuario.periodoAbierto, sobreId, grupoId, monto.toString()],
          );
        }
      });
    await insertar();
    expect(await codigoDeError(insertar())).toBe('23505');
  });
});

describe('periodo de cada transacción, días de tarjeta y vista de cuadre', () => {
  async function otraCuentaDeEfectivo(dueno: UsuarioDePrueba): Promise<string> {
    const resultado = await cliente.query<{ id: string }>(
      "INSERT INTO cuentas (usuario_id, nombre, tipo) VALUES ($1, $2, 'efectivo') RETURNING id",
      [dueno.id, `Cartera ${randomUUID()}`],
    );
    return resultado.rows[0]?.id ?? '';
  }

  async function transferenciaEntreEfectivos(dueno: UsuarioDePrueba, periodoId: string | null): Promise<void> {
    const cartera = await otraCuentaDeEfectivo(dueno);
    await enTransaccion(async () => {
      const resultado = await cliente.query<{ id: string }>(
        "INSERT INTO transacciones (usuario_id, fecha, descripcion, clase, periodo_id) VALUES ($1, '2025-06-20', 'Cajero', 'transferencia', $2) RETURNING id",
        [dueno.id, periodoId],
      );
      const id = resultado.rows[0]?.id ?? '';
      await movimiento(dueno, id, dueno.debito, -1_000n);
      await movimiento(dueno, id, cartera, 1_000n);
    });
  }

  async function descuadreDe(usuarioId: string): Promise<string | undefined> {
    const resultado = await cliente.query<{ descuadre_centavos: string }>(
      'SELECT descuadre_centavos FROM descuadre_por_usuario WHERE usuario_id = $1',
      [usuarioId],
    );
    return resultado.rows[0]?.descuadre_centavos;
  }

  it('acepta una transferencia entre efectivos en el periodo abierto', async () => {
    expect(await codigoDeError(transferenciaEntreEfectivos(usuario, usuario.periodoAbierto))).toBeNull();
  });

  it('rechaza una transferencia entre efectivos en un periodo cerrado aunque no toque sobres', async () => {
    expect(await codigoDeError(transferenciaEntreEfectivos(usuario, usuario.periodoCerrado))).toBe('P0203');
  });

  it('rechaza una transacción en el periodo de otro usuario', async () => {
    expect(await codigoDeError(transferenciaEntreEfectivos(usuario, otro.periodoAbierto))).toBe('P0111');
  });

  it('rechaza una transacción sin periodo', async () => {
    expect(await codigoDeError(transferenciaEntreEfectivos(usuario, null))).toBe('23502');
  });

  it('rechaza un movimiento de presupuesto en un periodo distinto al de su transacción', async () => {
    const intento = enTransaccion(async () => {
      const id = await nuevaTransaccion(usuario);
      await movimiento(usuario, id, usuario.debito, -500n);
      await movimiento(usuario, id, usuario.gastos, 500n);
      await cliente.query(
        "INSERT INTO movimientos_presupuesto (usuario_id, periodo_id, sobre_id, grupo_id, transaccion_id, monto_centavos, clase, fecha) VALUES ($1, $2, $3, $4, $4, -500, 'gasto', '2025-06-20')",
        [usuario.id, usuario.periodoCerrado, usuario.comida, id],
      );
    });
    expect(await codigoDeError(intento)).toBe('P0212');
  });

  it('acepta día de corte y día límite en una tarjeta', async () => {
    expect(
      await codigoDeError(cliente.query('UPDATE cuentas SET dia_de_corte = 5, dia_limite = 25 WHERE id = $1', [usuario.tarjeta])),
    ).toBeNull();
  });

  it.each([
    ['en una cuenta que no es tarjeta', 'debito', 5, 25],
    ['con día de corte 32', 'tarjeta', 32, 25],
    ['con día límite en cero', 'tarjeta', 5, 0],
    ['con día de corte pero sin día límite', 'tarjeta', 5, null],
  ] as const)('rechaza los días de tarjeta %s', async (_caso, cuenta, corte, limite) => {
    const intento = cliente.query('UPDATE cuentas SET dia_de_corte = $2, dia_limite = $3 WHERE id = $1', [
      usuario[cuenta],
      corte,
      limite,
    ]);
    expect(await codigoDeError(intento)).toBe('23514');
  });

  it('la vista de cuadre da cero para un usuario cuyos movimientos cuadran', async () => {
    expect(await descuadreDe(usuario.id)).toBe('0');
  });

  it('la vista de cuadre detecta efectivo que no está en ningún sobre', async () => {
    await cliente.query('BEGIN');
    try {
      await cliente.query('ALTER TABLE movimientos DISABLE TRIGGER trg_movimiento_cuadra_con_presupuesto');
      const id = await nuevaTransaccion(otro, 'ingreso');
      await movimiento(otro, id, otro.sueldo, -700n);
      await movimiento(otro, id, otro.debito, 700n);
      expect(await descuadreDe(otro.id)).toBe('-700');
    } finally {
      await cliente.query('ROLLBACK');
    }
  });
});

describe('devoluciones en la base', () => {
  async function devolucion(dueno: UsuarioDePrueba, compraId: string | null, monto: bigint): Promise<string> {
    let id = '';
    await enTransaccion(async () => {
      const resultado = await cliente.query<{ id: string }>(
        "INSERT INTO transacciones (usuario_id, fecha, descripcion, clase, periodo_id, relacionada_id) VALUES ($1, '2025-06-22', 'Devolución', 'devolucion', $2, $3) RETURNING id",
        [dueno.id, dueno.periodoAbierto, compraId],
      );
      id = resultado.rows[0]?.id ?? '';
      await movimiento(dueno, id, dueno.gastos, -monto);
      await movimiento(dueno, id, dueno.tarjeta, monto);
    });
    return id;
  }

  async function reversaDe(dueno: UsuarioDePrueba, originalId: string, montos: readonly [string, bigint][]): Promise<void> {
    await enTransaccion(async () => {
      const resultado = await cliente.query<{ id: string }>(
        "INSERT INTO transacciones (usuario_id, fecha, descripcion, clase, revierte_id, periodo_id) VALUES ($1, '2025-06-23', 'Reversa', 'reversa', $2, $3) RETURNING id",
        [dueno.id, originalId, dueno.periodoAbierto],
      );
      const id = resultado.rows[0]?.id ?? '';
      for (const [cuentaId, monto] of montos) {
        await movimiento(dueno, id, cuentaId, monto);
      }
    });
  }

  it('acepta devolver parte de un gasto', async () => {
    const compra = await gastoBalanceado(usuario);
    expect(await codigoDeError(devolucion(usuario, compra, 10_000n))).toBeNull();
  });

  it('rechaza una devolución mayor que el gasto', async () => {
    const compra = await gastoBalanceado(usuario);
    expect(await codigoDeError(devolucion(usuario, compra, 25_001n))).toBe('P0113');
  });

  it('rechaza varias devoluciones que juntas superan el gasto', async () => {
    const compra = await gastoBalanceado(usuario);
    await devolucion(usuario, compra, 20_000n);
    expect(await codigoDeError(devolucion(usuario, compra, 5_001n))).toBe('P0113');
  });

  it('una devolución revertida deja otra vez disponible lo que había regresado', async () => {
    const compra = await gastoBalanceado(usuario);
    const primera = await devolucion(usuario, compra, 25_000n);
    await reversaDe(usuario, primera, [
      [usuario.gastos, 25_000n],
      [usuario.tarjeta, -25_000n],
    ]);
    expect(await codigoDeError(devolucion(usuario, compra, 25_000n))).toBeNull();
  });

  it('rechaza una devolución de algo que no es un gasto', async () => {
    const compra = await gastoBalanceado(usuario);
    const primera = await devolucion(usuario, compra, 1_000n);
    expect(await codigoDeError(devolucion(usuario, primera, 500n))).toBe('P0112');
  });

  it('rechaza una devolución de la compra de otro usuario', async () => {
    const compraAjena = await gastoBalanceado(otro);
    expect(await codigoDeError(devolucion(usuario, compraAjena, 1_000n))).toBe('P0112');
  });

  it('rechaza una devolución que no dice de qué compra es', async () => {
    expect(await codigoDeError(devolucion(usuario, null, 1_000n))).toBe('23514');
  });

  it('rechaza revertir un gasto con devoluciones vigentes', async () => {
    const compra = await gastoBalanceado(usuario);
    await devolucion(usuario, compra, 1_000n);
    const intento = reversaDe(usuario, compra, [
      [usuario.tarjeta, 25_000n],
      [usuario.gastos, -25_000n],
    ]);
    expect(await codigoDeError(intento)).toBe('P0114');
  });

  it('una devolución no cambia de compra después de guardada', async () => {
    const compra = await gastoBalanceado(usuario);
    const otraCompra = await gastoBalanceado(usuario);
    const id = await devolucion(usuario, compra, 1_000n);
    expect(
      await codigoDeError(cliente.query('UPDATE transacciones SET relacionada_id = $2 WHERE id = $1', [id, otraCompra])),
    ).toBe('P0106');
  });
});

describe('notas por parte y estilo de categoría en la base', () => {
  async function gastoConNotaEnLaParte(dueno: UsuarioDePrueba, notas: string): Promise<void> {
    await enTransaccion(async () => {
      const transaccionId = await nuevaTransaccion(dueno);
      await movimiento(dueno, transaccionId, dueno.tarjeta, -25_000n);
      await cliente.query(
        'INSERT INTO movimientos (usuario_id, transaccion_id, cuenta_id, monto_centavos, notas) VALUES ($1, $2, $3, $4, $5)',
        [dueno.id, transaccionId, dueno.gastos, '25000', notas],
      );
    });
  }

  async function categoria(color: string | null, icono: string | null): Promise<void> {
    await cliente.query("INSERT INTO cuentas (usuario_id, nombre, tipo, color, icono) VALUES ($1, $2, 'gasto', $3, $4)", [
      usuario.id,
      `Categoría ${randomUUID()}`,
      color,
      icono,
    ]);
  }

  it('un movimiento guarda la nota de su parte', async () => {
    expect(await codigoDeError(gastoConNotaEnLaParte(usuario, '650 de comida corrida'))).toBeNull();
  });

  it('rechaza la nota de una parte vacía o de más de 2000 caracteres', async () => {
    expect(await codigoDeError(gastoConNotaEnLaParte(usuario, ''))).toBe('23514');
    expect(await codigoDeError(gastoConNotaEnLaParte(usuario, 'a'.repeat(2001)))).toBe('23514');
  });

  it('acepta una categoría con un tono de la paleta y un emoji', async () => {
    expect(await codigoDeError(categoria('salvia', '🐱'))).toBeNull();
    expect(await codigoDeError(categoria(null, null))).toBeNull();
  });

  it('rechaza un color fuera de la paleta, como un hex', async () => {
    expect(await codigoDeError(categoria('#ff0000', null))).toBe('23514');
  });

  it('rechaza un ícono vacío o de más de 16 caracteres', async () => {
    expect(await codigoDeError(categoria(null, ''))).toBe('23514');
    expect(await codigoDeError(categoria(null, 'a'.repeat(17)))).toBe('23514');
  });
});

describe('correcciones en la base', () => {
  async function correccionDe(dueno: UsuarioDePrueba, originalId: string, conReversa: boolean, clase = 'gasto'): Promise<void> {
    await enTransaccion(async () => {
      if (conReversa) {
        const reversa = await cliente.query<{ id: string }>(
          "INSERT INTO transacciones (usuario_id, fecha, descripcion, clase, revierte_id, periodo_id) VALUES ($1, '2025-06-23', 'Reversa', 'reversa', $2, $3) RETURNING id",
          [dueno.id, originalId, dueno.periodoAbierto],
        );
        const reversaId = reversa.rows[0]?.id ?? '';
        await movimiento(dueno, reversaId, dueno.tarjeta, 25_000n);
        await movimiento(dueno, reversaId, dueno.gastos, -25_000n);
      }
      const nueva = await cliente.query<{ id: string }>(
        "INSERT INTO transacciones (usuario_id, fecha, descripcion, clase, periodo_id, corrige_id) VALUES ($1, '2025-06-23', 'Corregido', $2, $3, $4) RETURNING id",
        [dueno.id, clase, dueno.periodoAbierto, originalId],
      );
      const nuevaId = nueva.rows[0]?.id ?? '';
      await movimiento(dueno, nuevaId, dueno.tarjeta, -20_000n);
      await movimiento(dueno, nuevaId, dueno.gastos, 20_000n);
    });
  }

  it('acepta una corrección cuando el original se deshace en la misma operación', async () => {
    const original = await gastoBalanceado(usuario);
    expect(await codigoDeError(correccionDe(usuario, original, true))).toBeNull();
  });

  it('rechaza una corrección si el original no queda deshecho', async () => {
    const original = await gastoBalanceado(usuario);
    expect(await codigoDeError(correccionDe(usuario, original, false))).toBe('P0116');
  });

  it('rechaza una reversa marcada como corrección', async () => {
    const original = await gastoBalanceado(usuario);
    expect(await codigoDeError(correccionDe(usuario, original, true, 'reversa'))).not.toBeNull();
  });

  it('rechaza corregir dos veces el mismo original', async () => {
    const original = await gastoBalanceado(usuario);
    await correccionDe(usuario, original, true);
    expect(await codigoDeError(correccionDe(usuario, original, true))).toBe('23505');
  });
});

describe('cuentas de inversión en la base', () => {
  it('rechaza marcar como inversión una cuenta que no es de efectivo', async () => {
    const intento = cliente.query('UPDATE cuentas SET es_inversion = true WHERE id = $1', [usuario.tarjeta]);
    expect(await codigoDeError(intento)).not.toBeNull();
  });

  it('una cuenta no cambia de ser o no ser de inversión', async () => {
    expect(await codigoDeError(cliente.query('UPDATE cuentas SET es_inversion = true WHERE id = $1', [usuario.debito]))).toBe('P0117');
  });

  it('rechaza ocultar una fuente de ingreso y acepta ocultar el débito', async () => {
    expect(await codigoDeError(cliente.query('UPDATE cuentas SET oculta = true WHERE id = $1', [usuario.sueldo]))).toBe('23514');
    expect(await codigoDeError(cliente.query('UPDATE cuentas SET oculta = true WHERE id = $1', [usuario.debito]))).toBeNull();
    await cliente.query('UPDATE cuentas SET oculta = false WHERE id = $1', [usuario.debito]);
  });
});

describe('editar periodos y deshacer movimientos entre sobres en la base', () => {
  async function asignacionDe(dueno: UsuarioDePrueba): Promise<string> {
    const grupoId = randomUUID();
    await enTransaccion(async () => {
      for (const [sobreId, monto] of [
        [dueno.porRepartir, '-100'],
        [dueno.comida, '100'],
      ] as const) {
        await cliente.query(
          "INSERT INTO movimientos_presupuesto (usuario_id, periodo_id, sobre_id, grupo_id, monto_centavos, clase, fecha) VALUES ($1, $2, $3, $4, $5, 'asignacion', '2025-06-20')",
          [dueno.id, dueno.periodoAbierto, sobreId, grupoId, monto],
        );
      }
    });
    return grupoId;
  }

  function registrarReversa(dueno: UsuarioDePrueba, grupoId: string, reversaGrupoId: string = randomUUID()) {
    return cliente.query(
      "INSERT INTO reversas_de_grupo (grupo_id, reversa_grupo_id, usuario_id, fecha) VALUES ($1, $2, $3, '2025-06-21')",
      [grupoId, reversaGrupoId, dueno.id],
    );
  }

  it('rechaza mover el inicio del periodo abierto si ya no sigue al anterior', async () => {
    const intento = cliente.query("UPDATE periodos SET inicia = '2025-06-16' WHERE id = $1", [usuario.periodoAbierto]);
    expect(await codigoDeError(intento)).toBe('P0209');
  });

  it('acepta alargar el fin del periodo abierto', async () => {
    expect(
      await codigoDeError(cliente.query("UPDATE periodos SET termina = '2025-07-20' WHERE id = $1", [usuario.periodoAbierto])),
    ).toBeNull();
    await cliente.query("UPDATE periodos SET termina = '2025-07-14' WHERE id = $1", [usuario.periodoAbierto]);
  });

  it('un movimiento entre sobres se deshace una sola vez', async () => {
    const grupoId = await asignacionDe(usuario);
    expect(await codigoDeError(registrarReversa(usuario, grupoId))).toBeNull();
    expect(await codigoDeError(registrarReversa(usuario, grupoId))).toBe('23505');
  });

  it('no se registra la reversa de un movimiento de otro usuario', async () => {
    const grupoId = await asignacionDe(otro);
    expect(await codigoDeError(registrarReversa(usuario, grupoId))).toBe('P0214');
  });

  it('la reversa de un movimiento entre sobres no se deshace', async () => {
    const grupoId = await asignacionDe(usuario);
    const reversaGrupoId = await asignacionDe(usuario);
    await registrarReversa(usuario, grupoId, reversaGrupoId);
    expect(await codigoDeError(registrarReversa(usuario, reversaGrupoId))).toBe('P0215');
  });

  it('una reversa registrada no se borra', async () => {
    const grupoId = await asignacionDe(usuario);
    await registrarReversa(usuario, grupoId);
    expect(await codigoDeError(cliente.query('DELETE FROM reversas_de_grupo WHERE grupo_id = $1', [grupoId]))).toBe('P0216');
  });
});

describe('descripción de sobres en la base', () => {
  it('acepta una descripción y rechaza una vacía o de más de 500 letras', async () => {
    const actualizar = (descripcion: string) =>
      cliente.query('UPDATE sobres SET descripcion = $1 WHERE id = $2', [descripcion, usuario.comida]);
    expect(await codigoDeError(actualizar('Súper y mercado'))).toBeNull();
    expect(await codigoDeError(actualizar(''))).toBe('23514');
    expect(await codigoDeError(actualizar('a'.repeat(501)))).toBe('23514');
  });
});
