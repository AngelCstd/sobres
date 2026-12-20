import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { ajustarSaldo } from '../servicios/ajustar-saldo.js';
import { claveDeIdempotencia, id, montoConSigno, notas } from './esquemas.js';

const esquemaDeAjuste = z.strictObject({
  cuentaId: id,
  saldoRealCentavos: montoConSigno,
  sobreId: id.nullish().transform((valor) => valor ?? null),
  notas,
});

export function rutasDeAjustes(repos: Repositorios): Router {
  const router = Router();

  router.post('/ajustes', async (peticion, respuesta) => {
    const datos = esquemaDeAjuste.parse(peticion.body);
    const resultado = await ajustarSaldo(repos, {
      usuarioId: usuarioActual(respuesta),
      cuentaId: datos.cuentaId,
      saldoReal: datos.saldoRealCentavos,
      sobreId: datos.sobreId,
      notas: datos.notas,
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
