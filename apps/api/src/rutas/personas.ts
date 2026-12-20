import { type Request, type Response, Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import type { Registro } from '../servicios/comunes.js';
import { cobrarPrestamo } from '../servicios/cobrar-prestamo.js';
import type { PedidoConPersona } from '../servicios/con-persona.js';
import { pagarDeuda } from '../servicios/pagar-deuda.js';
import { pedirPrestado } from '../servicios/pedir-prestado.js';
import { type PedidoDePrestamo, prestar } from '../servicios/prestar.js';
import { claveDeIdempotencia, descripcion, fechaDelMovimiento, id, montoEnCentavos, notas } from './esquemas.js';

export const esquemaConPersona = z.object({
  cuentaEfectivoId: id,
  cuentaPersonaId: id,
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
  descripcion,
  notas,
});

const esquemaDeSobreOrigen = z.object({ sobreOrigenId: id });

export const esquemaDePrestamo = z.object({
  cuentaOrigenId: id,
  cuentaPersonaId: id,
  sobreOrigenId: id.nullish().transform((valor) => valor ?? null),
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
  descripcion,
  notas,
});

type DatosDelPedido<P> = Omit<P, 'usuarioId' | 'claveIdempotencia' | 'corrige'>;

export function pedidoDePrestamo(datos: z.infer<typeof esquemaDePrestamo>): DatosDelPedido<PedidoDePrestamo> {
  return {
    cuentaOrigenId: datos.cuentaOrigenId,
    cuentaPersonaId: datos.cuentaPersonaId,
    sobreOrigenId: datos.sobreOrigenId,
    monto: datos.montoCentavos,
    fecha: datos.fecha,
    descripcion: datos.descripcion,
    notas: datos.notas,
  };
}

export function pedidoConPersona(datos: z.infer<typeof esquemaConPersona>): DatosDelPedido<PedidoConPersona> {
  return {
    cuentaEfectivoId: datos.cuentaEfectivoId,
    cuentaPersonaId: datos.cuentaPersonaId,
    monto: datos.montoCentavos,
    fecha: datos.fecha,
    descripcion: datos.descripcion,
    notas: datos.notas,
  };
}

type Servicio<P> = (repos: Repositorios, pedido: P) => Promise<Registro>;

export function rutasDePersonas(repos: Repositorios): Router {
  const router = Router();

  function pedidoDe(peticion: Request, respuesta: Response): PedidoConPersona {
    return {
      ...pedidoConPersona(esquemaConPersona.parse(peticion.body)),
      usuarioId: usuarioActual(respuesta),
      claveIdempotencia: claveDeIdempotencia(peticion),
    };
  }

  function rutaConPersona(camino: string, servicio: Servicio<PedidoConPersona>): void {
    router.post(camino, async (peticion, respuesta) => {
      respuesta.status(201).json(await servicio(repos, pedidoDe(peticion, respuesta)));
    });
  }

  function rutaConSobre(camino: string, servicio: Servicio<PedidoConPersona & { readonly sobreOrigenId: string }>): void {
    router.post(camino, async (peticion, respuesta) => {
      const { sobreOrigenId } = esquemaDeSobreOrigen.parse(peticion.body);
      respuesta.status(201).json(await servicio(repos, { ...pedidoDe(peticion, respuesta), sobreOrigenId }));
    });
  }

  rutaConSobre('/pagos-de-deuda', pagarDeuda);
  router.post('/prestamos', async (peticion, respuesta) => {
    const pedido = pedidoDePrestamo(esquemaDePrestamo.parse(peticion.body));
    respuesta.status(201).json(await prestar(repos, { ...pedido, usuarioId: usuarioActual(respuesta), claveIdempotencia: claveDeIdempotencia(peticion) }));
  });
  rutaConPersona('/cobros', cobrarPrestamo);
  rutaConPersona('/deudas', pedirPrestado);

  return router;
}
