import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { actualizarInversion } from '../servicios/actualizar-inversion.js';
import { claveDeIdempotencia, id, montoNoNegativo, notas, parametro } from './esquemas.js';

const esquemaDeActualizacion = z.strictObject({
  saldoRealCentavos: montoNoNegativo,
  sobreId: id,
  notas,
});

export function rutasDeInversiones(repos: Repositorios): Router {
  const router = Router();

  router.post('/cuentas/:cuentaId/saldo-de-inversion', async (peticion, respuesta) => {
    const datos = esquemaDeActualizacion.parse(peticion.body);
    const resultado = await actualizarInversion(repos, {
      usuarioId: usuarioActual(respuesta),
      cuentaId: parametro(peticion, 'cuentaId'),
      saldoReal: datos.saldoRealCentavos,
      sobreId: datos.sobreId,
      notas: datos.notas,
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
