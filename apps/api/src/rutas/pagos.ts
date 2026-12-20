import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { type ParteDelPago, registrarPago } from '../servicios/registrar-pago.js';
import { claveDeIdempotencia, descripcion, fechaDelMovimiento, id, montoEnCentavos, notas } from './esquemas.js';

export const MAXIMO_DE_PARTES = 20;

const parteDeGasto = z.object({
  tipo: z.literal('gasto'),
  montoCentavos: montoEnCentavos,
  sobreId: id,
  categoriaId: id.optional(),
  notas,
});

const parteDePrestamo = z.object({
  tipo: z.literal('prestamo'),
  montoCentavos: montoEnCentavos,
  sobreId: id.nullish().transform((valor) => valor ?? null),
  cuentaPersonaId: id,
  notas,
});

export const esquemaDePago = z.object({
  cuentaOrigenId: id,
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
  descripcion,
  notas,
  partes: z.array(z.discriminatedUnion('tipo', [parteDeGasto, parteDePrestamo])).min(1).max(MAXIMO_DE_PARTES),
});

function aParte(parte: z.infer<typeof esquemaDePago>['partes'][number]): ParteDelPago {
  if (parte.tipo === 'gasto') {
    return {
      tipo: 'gasto',
      monto: parte.montoCentavos,
      sobreId: parte.sobreId,
      categoriaId: parte.categoriaId ?? null,
      notas: parte.notas,
    };
  }
  return {
    tipo: 'prestamo',
    monto: parte.montoCentavos,
    sobreId: parte.sobreId,
    cuentaPersonaId: parte.cuentaPersonaId,
    notas: parte.notas,
  };
}

export function pedidoDePago(datos: z.infer<typeof esquemaDePago>) {
  return {
    cuentaOrigenId: datos.cuentaOrigenId,
    total: datos.montoCentavos,
    partes: datos.partes.map(aParte),
    fecha: datos.fecha,
    descripcion: datos.descripcion,
    notas: datos.notas,
  };
}

export function rutasDePagos(repos: Repositorios): Router {
  const router = Router();

  router.post('/pagos', async (peticion, respuesta) => {
    const datos = esquemaDePago.parse(peticion.body);
    const resultado = await registrarPago(
      repos,
      { ...pedidoDePago(datos), usuarioId: usuarioActual(respuesta), claveIdempotencia: claveDeIdempotencia(peticion) },
      'pago_dividido',
    );
    respuesta.status(201).json(resultado);
  });

  return router;
}
