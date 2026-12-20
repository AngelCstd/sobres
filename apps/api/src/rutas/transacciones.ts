import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import type { Registro } from '../servicios/comunes.js';
import { corregirTransaccion, type RegistrarCorreccion } from '../servicios/corregir-transaccion.js';
import { pedirPrestado } from '../servicios/pedir-prestado.js';
import { prestar } from '../servicios/prestar.js';
import { registrarDevolucion } from '../servicios/registrar-devolucion.js';
import { registrarGasto } from '../servicios/registrar-gasto.js';
import { registrarIngreso } from '../servicios/registrar-ingreso.js';
import { registrarPago } from '../servicios/registrar-pago.js';
import { registrarTransferencia } from '../servicios/registrar-transferencia.js';
import { revertirTransaccion } from '../servicios/revertir-transaccion.js';
import { claveDeIdempotencia, descripcion, fechaDelMovimiento, id, montoEnCentavos, notas, parametro } from './esquemas.js';
import { esquemaDeGasto, pedidoDeGasto } from './gastos.js';
import { esquemaDeIngreso, pedidoDeIngreso } from './ingresos.js';
import { esquemaDePago, pedidoDePago } from './pagos.js';
import { esquemaConPersona, esquemaDePrestamo, pedidoConPersona, pedidoDePrestamo } from './personas.js';
import { esquemaDeTransferencia, pedidoDeTransferencia } from './transferencias.js';

const esquemaDeReversa = z.object({ fecha: fechaDelMovimiento, notas });

const esquemaDeDevolucion = z.object({
  transaccionId: id,
  sobreId: id,
  categoriaId: id.nullish().transform((valor) => valor ?? null),
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
  descripcion: descripcion.nullish().transform((valor) => valor ?? null),
  notas,
});

const esquemaDeCorreccion = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('gasto'), datos: esquemaDeGasto }),
  z.strictObject({ tipo: z.literal('pago'), datos: esquemaDePago }),
  z.strictObject({ tipo: z.literal('prestamo'), datos: esquemaDePrestamo }),
  z.strictObject({ tipo: z.literal('ingreso'), datos: esquemaDeIngreso }),
  z.strictObject({ tipo: z.literal('transferencia'), datos: esquemaDeTransferencia }),
  z.strictObject({ tipo: z.literal('deuda'), datos: esquemaConPersona }),
]);

interface Firma {
  readonly usuarioId: string;
  readonly claveIdempotencia: string | null;
}

function registroDeLaCorreccion(
  repos: Repositorios,
  correccion: z.infer<typeof esquemaDeCorreccion>,
  firma: Firma,
): RegistrarCorreccion {
  return (corrige): Promise<Registro> => {
    switch (correccion.tipo) {
      case 'gasto':
        return registrarGasto(repos, { ...pedidoDeGasto(correccion.datos), ...firma, corrige });
      case 'pago':
        return registrarPago(repos, { ...pedidoDePago(correccion.datos), ...firma, corrige }, 'pago_dividido');
      case 'prestamo':
        return prestar(repos, { ...pedidoDePrestamo(correccion.datos), ...firma, corrige });
      case 'ingreso':
        return registrarIngreso(repos, { ...pedidoDeIngreso(correccion.datos), ...firma, corrige });
      case 'transferencia':
        return registrarTransferencia(repos, { ...pedidoDeTransferencia(correccion.datos), ...firma, corrige });
      case 'deuda':
        return pedirPrestado(repos, { ...pedidoConPersona(correccion.datos), ...firma, corrige });
    }
  };
}

export function rutasDeTransacciones(repos: Repositorios): Router {
  const router = Router();

  router.post('/transacciones/:transaccionId/reversa', async (peticion, respuesta) => {
    const datos = esquemaDeReversa.parse(peticion.body);
    const resultado = await revertirTransaccion(repos, {
      usuarioId: usuarioActual(respuesta),
      transaccionId: parametro(peticion, 'transaccionId'),
      fecha: datos.fecha,
      notas: datos.notas,
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  router.post('/transacciones/:transaccionId/correccion', async (peticion, respuesta) => {
    const correccion = esquemaDeCorreccion.parse(peticion.body);
    const firma = { usuarioId: usuarioActual(respuesta), claveIdempotencia: claveDeIdempotencia(peticion) };
    const resultado = await corregirTransaccion(
      repos,
      { ...firma, transaccionId: parametro(peticion, 'transaccionId'), tipo: correccion.tipo },
      registroDeLaCorreccion(repos, correccion, firma),
    );
    respuesta.status(201).json(resultado);
  });

  router.post('/devoluciones', async (peticion, respuesta) => {
    const datos = esquemaDeDevolucion.parse(peticion.body);
    const resultado = await registrarDevolucion(repos, {
      transaccionId: datos.transaccionId,
      sobreId: datos.sobreId,
      categoriaId: datos.categoriaId,
      monto: datos.montoCentavos,
      fecha: datos.fecha,
      descripcion: datos.descripcion,
      notas: datos.notas,
      usuarioId: usuarioActual(respuesta),
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
