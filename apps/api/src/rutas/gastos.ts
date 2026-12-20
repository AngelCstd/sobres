import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { registrarGasto } from '../servicios/registrar-gasto.js';
import { claveDeIdempotencia, descripcion, fechaDelMovimiento, id, montoEnCentavos, notas } from './esquemas.js';

export const esquemaDeGasto = z.object({
  cuentaOrigenId: id,
  sobreId: id,
  categoriaId: id.optional(),
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
  descripcion,
  notas,
});

export function pedidoDeGasto(datos: z.infer<typeof esquemaDeGasto>) {
  return {
    cuentaOrigenId: datos.cuentaOrigenId,
    sobreId: datos.sobreId,
    categoriaId: datos.categoriaId ?? null,
    monto: datos.montoCentavos,
    fecha: datos.fecha,
    descripcion: datos.descripcion,
    notas: datos.notas,
  };
}

export function rutasDeGastos(repos: Repositorios): Router {
  const router = Router();

  router.post('/gastos', async (peticion, respuesta) => {
    const datos = esquemaDeGasto.parse(peticion.body);
    const resultado = await registrarGasto(repos, {
      ...pedidoDeGasto(datos),
      usuarioId: usuarioActual(respuesta),
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
