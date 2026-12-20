import { randomUUID } from 'node:crypto';
import pg from 'pg';

export function urlDirecta(): string {
  const url = process.env['DIRECT_URL'];
  if (url === undefined || url === '') {
    throw new Error('Falta DIRECT_URL en apps/api/.env: copia apps/api/.env.example y pon la conexión de sesión (puerto 5432).');
  }
  return url;
}

export async function conectar(): Promise<pg.Client> {
  const cliente = new pg.Client({ connectionString: urlDirecta() });
  await cliente.connect();
  return cliente;
}

export interface UsuarioDePrueba {
  readonly id: string;
  readonly debito: string;
  readonly tarjeta: string;
  readonly gastos: string;
  readonly sueldo: string;
  readonly porRepartir: string;
  readonly comida: string;
  readonly periodoAbierto: string;
  readonly periodoCerrado: string;
}

async function insertarId(cliente: pg.Client, sql: string, valores: unknown[]): Promise<string> {
  const resultado = await cliente.query<{ id: string }>(sql, valores);
  const fila = resultado.rows[0];
  if (fila === undefined) {
    throw new Error('La inserción no devolvió id');
  }
  return fila.id;
}

export async function crearUsuarioDePrueba(cliente: pg.Client): Promise<UsuarioDePrueba> {
  const id = randomUUID();
  await cliente.query('INSERT INTO auth.users (id) VALUES ($1)', [id]);
  await cliente.query('INSERT INTO perfiles (id) VALUES ($1)', [id]);
  const cuenta = (nombre: string, tipo: string, moneda = 'MXN') =>
    insertarId(cliente, 'INSERT INTO cuentas (usuario_id, nombre, tipo, moneda) VALUES ($1, $2, $3, $4) RETURNING id', [
      id,
      nombre,
      tipo,
      moneda,
    ]);
  const debito = await cuenta('Débito', 'efectivo');
  const tarjeta = await cuenta('Tarjeta', 'tarjeta');
  const gastos = await cuenta('Gastos', 'gasto');
  const sueldo = await cuenta('Trabajo', 'ingreso');
  const porRepartir = await insertarId(
    cliente,
    "INSERT INTO sobres (usuario_id, nombre, tipo) VALUES ($1, 'Por repartir', 'por_repartir') RETURNING id",
    [id],
  );
  const comida = await insertarId(
    cliente,
    "INSERT INTO sobres (usuario_id, nombre, tipo, monto_objetivo_centavos) VALUES ($1, 'Comida', 'gasto', 600000) RETURNING id",
    [id],
  );
  const periodoCerrado = await insertarId(
    cliente,
    "INSERT INTO periodos (usuario_id, nombre, inicia, termina, cerrado_en) VALUES ($1, 'Mayo 2025', '2025-05-15', '2025-06-14', now()) RETURNING id",
    [id],
  );
  const periodoAbierto = await insertarId(
    cliente,
    "INSERT INTO periodos (usuario_id, nombre, inicia, termina) VALUES ($1, 'Junio 2025', '2025-06-15', '2025-07-14') RETURNING id",
    [id],
  );
  return { id, debito, tarjeta, gastos, sueldo, porRepartir, comida, periodoAbierto, periodoCerrado };
}

export async function codigoDeError(promesa: Promise<unknown>): Promise<string | null> {
  try {
    await promesa;
    return null;
  } catch (error: unknown) {
    return error instanceof pg.DatabaseError ? (error.code ?? 'SIN_CODIGO') : 'NO_ES_DE_BASE';
  }
}
