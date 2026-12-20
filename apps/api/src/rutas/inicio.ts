import { Router } from 'express';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { prepararUsuario } from '../servicios/preparar-usuario.js';

export function rutasDeInicio(repos: Repositorios): Router {
  const router = Router();

  router.post('/inicio', async (_peticion, respuesta) => {
    await prepararUsuario(repos, usuarioActual(respuesta));
    respuesta.status(204).end();
  });

  return router;
}
