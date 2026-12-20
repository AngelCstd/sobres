import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { registrarIngreso } from '../servicios/registrar-ingreso.js';
import { claveDeIdempotencia, descripcion, fechaDelMovimiento, id, montoEnCentavos, notas } from './esquemas.js';

export const esquemaDeIngreso = z.object({
  fuenteId: id,
  cuentaDestinoId: id,
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
  descripcion,
  notas,
});

export function pedidoDeIngreso(datos: z.infer<typeof esquemaDeIngreso>) {
  return {
    fuenteId: datos.fuenteId,
    cuentaDestinoId: datos.cuentaDestinoId,
    monto: datos.montoCentavos,
    fecha: datos.fecha,
    descripcion: datos.descripcion,
    notas: datos.notas,
  };
}

export function rutasDeIngresos(repos: Repositorios): Router {
  const router = Router();

  router.post('/ingresos', async (peticion, respuesta) => {
    const datos = esquemaDeIngreso.parse(peticion.body);
    const resultado = await registrarIngreso(repos, {
      ...pedidoDeIngreso(datos),
      usuarioId: usuarioActual(respuesta),
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
