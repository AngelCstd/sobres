import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { cambiarDiasDeTarjeta, consultarTarjetas } from '../servicios/tarjetas.js';
import { diaDelMes, parametro } from './esquemas.js';

const esquemaDeDias = z.object({ diaDeCorte: diaDelMes, diaLimite: diaDelMes });

export function rutasDeTarjetas(repos: Repositorios): Router {
  const router = Router();

  router.get('/tarjetas', async (_peticion, respuesta) => {
    respuesta.json(await consultarTarjetas(repos, usuarioActual(respuesta)));
  });

  router.put('/tarjetas/:cuentaId/dias', async (peticion, respuesta) => {
    const dias = esquemaDeDias.parse(peticion.body);
    await cambiarDiasDeTarjeta(repos, { ...dias, usuarioId: usuarioActual(respuesta), cuentaId: parametro(peticion, 'cuentaId') });
    respuesta.status(204).end();
  });

  return router;
}
