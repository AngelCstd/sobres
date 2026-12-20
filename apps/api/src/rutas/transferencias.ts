import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { registrarTransferencia } from '../servicios/registrar-transferencia.js';
import { claveDeIdempotencia, descripcion, fechaDelMovimiento, id, montoEnCentavos, notas } from './esquemas.js';

export const esquemaDeTransferencia = z.object({
  cuentaOrigenId: id,
  cuentaDestinoId: id,
  montoCentavos: montoEnCentavos,
  sobreDelFaltanteId: id.nullish().transform((valor) => valor ?? null),
  fecha: fechaDelMovimiento,
  descripcion,
  notas,
});

export function pedidoDeTransferencia(datos: z.infer<typeof esquemaDeTransferencia>) {
  return {
    cuentaOrigenId: datos.cuentaOrigenId,
    cuentaDestinoId: datos.cuentaDestinoId,
    monto: datos.montoCentavos,
    sobreDelFaltanteId: datos.sobreDelFaltanteId,
    fecha: datos.fecha,
    descripcion: datos.descripcion,
    notas: datos.notas,
  };
}

export function rutasDeTransferencias(repos: Repositorios): Router {
  const router = Router();

  router.post('/transferencias', async (peticion, respuesta) => {
    const datos = esquemaDeTransferencia.parse(peticion.body);
    const resultado = await registrarTransferencia(repos, {
      ...pedidoDeTransferencia(datos),
      usuarioId: usuarioActual(respuesta),
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
