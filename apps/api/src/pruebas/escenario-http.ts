import { z } from 'zod';
import { descuadreDelPresupuesto } from '@presupuestos/dominio';
import request from 'supertest';
import { crearApp } from '../app.js';
import type { Cuenta, Periodo, Sobre } from '../repositorios/index.js';
import { crearRepositoriosEnMemoria, type RepositoriosEnMemoria } from '../repositorios/memoria/index.js';

export const ANGEL = 'usuario-angel';
export const OTRO = 'usuario-otro';
const TOKEN = 'token-valido';

const cuenta = (id: string, tipo: Cuenta['tipo'], usuarioId = ANGEL) => ({ id, tipo, usuarioId });
const sobre = (id: string, tipo: Sobre['tipo'], cuentaTarjetaId: string | null = null, usuarioId = ANGEL) => ({
  id,
  tipo,
  cuentaTarjetaId,
  usuarioId,
});
const periodo = (id: string, inicia: string, termina: string, cerrado: boolean): Periodo & { usuarioId: string } => ({
  id,
  inicia,
  termina,
  cerrado,
  usuarioId: ANGEL,
});

export const CUENTAS_DE_EFECTIVO: ReadonlySet<string> = new Set(['debito', 'efectivo']);

export interface OpcionesDelEscenario {
  readonly hoy?: string;
  readonly sinPeriodos?: boolean;
}

export function montarApp(opciones: OpcionesDelEscenario = {}) {
  const memoria = crearRepositoriosEnMemoria({
    ...(opciones.hoy === undefined ? {} : { hoy: opciones.hoy }),
    cuentas: [
      cuenta('debito', 'efectivo'),
      cuenta('efectivo', 'efectivo'),
      cuenta('tarjeta', 'tarjeta'),
      cuenta('sueldo', 'ingreso'),
      cuenta('gastos', 'gasto'),
      cuenta('ana', 'persona'),
      cuenta('debito-ajeno', 'efectivo', OTRO),
    ],
    sobres: [
      sobre('comida', 'gasto'),
      sobre('gatitos', 'ahorro'),
      sobre('pr', 'por_repartir'),
      sobre('pago-tarjeta', 'pago_tarjeta', 'tarjeta'),
    ],
    periodos:
      opciones.sinPeriodos === true
        ? []
        : [periodo('mayo', '2025-05-15', '2025-06-14', true), periodo('junio', '2025-06-15', '2025-07-14', false)],
    diasDePago: { [ANGEL]: 15 },
  });
  const app = crearApp({
    repos: memoria.repos,
    verificarToken: (token) => Promise.resolve(token === TOKEN ? ANGEL : null),
  });
  return { app, memoria };
}

export type AppDePrueba = ReturnType<typeof montarApp>['app'];

export function enviar(app: AppDePrueba, ruta: string, cuerpo: object, clave?: string) {
  const peticion = request(app).post(ruta).set('Authorization', `Bearer ${TOKEN}`);
  return (clave === undefined ? peticion : peticion.set('Idempotency-Key', clave)).send(cuerpo);
}

export async function cerrarJunioYAbrirJulio(app: AppDePrueba, decisiones: object = {}): Promise<string> {
  const cierre = await enviar(app, '/periodos/junio/cierre', { decisiones });
  const siguiente = z.object({ siguientePeriodo: z.object({ id: z.string() }) }).parse(cierre.body);
  return siguiente.siguientePeriodo.id;
}

export function descuadreTotal(memoria: RepositoriosEnMemoria): bigint {
  return descuadreDelPresupuesto({
    movimientosDeDinero: memoria.guardadas.flatMap((operacion) => operacion.movimientos),
    cuentasDeEfectivo: CUENTAS_DE_EFECTIVO,
    movimientosDePresupuesto: memoria.presupuesto,
  });
}

export function saldoDeSobre(memoria: RepositoriosEnMemoria, sobreId: string): bigint {
  return memoria.presupuesto
    .filter((movimiento) => movimiento.sobreId === sobreId)
    .reduce<bigint>((total, movimiento) => total + movimiento.monto, 0n);
}

export function saldoDeCuenta(memoria: RepositoriosEnMemoria, cuentaId: string): bigint {
  return memoria.guardadas
    .flatMap((operacion) => operacion.movimientos)
    .filter((movimiento) => movimiento.cuentaId === cuentaId)
    .reduce<bigint>((total, movimiento) => total + movimiento.monto, 0n);
}

const objeto = z.record(z.string(), z.unknown());

export function texto(respuesta: { body: unknown }, campo: string): string {
  return z.string().parse(objeto.parse(respuesta.body)[campo]);
}

export function filas(respuesta: { body: unknown }): Record<string, unknown>[] {
  return z.array(objeto).parse(respuesta.body);
}

export function estadoDeSobre(respuesta: { body: unknown }, sobreId: string): unknown {
  return filas(respuesta).find((fila) => objeto.parse(fila['sobre'])['id'] === sobreId)?.['estado'];
}

export function sobreDeTipo(respuesta: { body: unknown }, tipo: string): Record<string, unknown> | undefined {
  return filas(respuesta)
    .map((fila) => objeto.parse(fila['sobre']))
    .find((sobre) => sobre['tipo'] === tipo);
}
