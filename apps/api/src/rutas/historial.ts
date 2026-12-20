import { TIPOS_DEL_HISTORIAL } from '@presupuestos/dominio';
import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { CursorDelHistorial, Repositorios } from '../repositorios/index.js';
import {
  consultarGrupoDeSobres,
  consultarHistorial,
  consultarTransaccion,
  MAXIMO_POR_PAGINA,
  MOVIMIENTOS_POR_PAGINA,
} from '../servicios/consultar-historial.js';
import { parametro } from './esquemas.js';

const esquemaDelCursor = z.strictObject({ fecha: z.string(), creada: z.string(), id: z.string() });

function codificarCursor(cursor: CursorDelHistorial | null): string | null {
  return cursor === null ? null : Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

const cursor = z
  .string()
  .optional()
  .transform((texto, contexto): CursorDelHistorial | null => {
    if (texto === undefined) {
      return null;
    }
    try {
      return esquemaDelCursor.parse(JSON.parse(Buffer.from(texto, 'base64url').toString('utf8')));
    } catch {
      contexto.addIssue({ code: 'custom', message: 'El cursor no es válido: usa el que vino en "siguiente".' });
      return z.NEVER;
    }
  });

const opcional = z
  .string()
  .trim()
  .optional()
  .transform((texto) => (texto === undefined || texto === '' ? null : texto));

const esquemaDeConsulta = z.object({
  tipo: z
    .enum(TIPOS_DEL_HISTORIAL)
    .optional()
    .transform((tipo) => tipo ?? null),
  buscar: opcional,
  periodoId: opcional,
  cuentaId: opcional,
  sobreId: opcional,
  cursor,
  limite: z.coerce.number().int().min(1).max(MAXIMO_POR_PAGINA).default(MOVIMIENTOS_POR_PAGINA),
});

export function rutasDeHistorial(repos: Repositorios): Router {
  const router = Router();

  router.get('/movimientos', async (peticion, respuesta) => {
    const consulta = esquemaDeConsulta.parse(peticion.query);
    const pagina = await consultarHistorial(repos, usuarioActual(respuesta), {
      tipo: consulta.tipo,
      buscar: consulta.buscar,
      periodoId: consulta.periodoId,
      cuentaId: consulta.cuentaId,
      sobreId: consulta.sobreId,
      despuesDe: consulta.cursor,
      limite: consulta.limite,
    });
    respuesta.json({ movimientos: pagina.movimientos, siguiente: codificarCursor(pagina.siguiente) });
  });

  router.get('/transacciones/:transaccionId', async (peticion, respuesta) => {
    respuesta.json(await consultarTransaccion(repos, usuarioActual(respuesta), parametro(peticion, 'transaccionId')));
  });

  router.get('/movimientos-entre-sobres/:grupoId', async (peticion, respuesta) => {
    respuesta.json(await consultarGrupoDeSobres(repos, usuarioActual(respuesta), parametro(peticion, 'grupoId')));
  });

  return router;
}
