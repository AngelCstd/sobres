import { Router } from 'express';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { consultarResumen, consultarResumenDelPeriodo } from '../servicios/consultar-resumen.js';
import { parametro } from './esquemas.js';

export function rutasDeResumen(repos: Repositorios): Router {
  const router = Router();

  router.get('/resumen', async (_peticion, respuesta) => {
    respuesta.json(await consultarResumen(repos, usuarioActual(respuesta)));
  });

  router.get('/periodos/:periodoId/resumen', async (peticion, respuesta) => {
    respuesta.json(await consultarResumenDelPeriodo(repos, usuarioActual(respuesta), parametro(peticion, 'periodoId')));
  });

  return router;
}
