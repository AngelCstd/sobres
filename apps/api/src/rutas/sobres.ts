import { centavos } from '@presupuestos/dominio';
import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { asignarASobre } from '../servicios/asignar-a-sobre.js';
import { consultarMovimientosDeSobre } from '../servicios/consultar-movimientos-de-sobre.js';
import { consultarSobres } from '../servicios/consultar-sobres.js';
import { crearSobre } from '../servicios/crear-sobre.js';
import { deshacerMovimientoEntreSobres } from '../servicios/deshacer-movimiento-entre-sobres.js';
import { editarSobre, eliminarSobre } from '../servicios/editar-sobres.js';
import { moverEntreSobres } from '../servicios/mover-entre-sobres.js';
import {
  claveDeIdempotencia,
  fechaDelMovimiento,
  iconoDeCategoria,
  id,
  montoEnCentavos,
  montoNoNegativo,
  nombre,
  parametro,
} from './esquemas.js';
import {
  archivadoNuevo,
  conAlMenosUnCambio,
  descripcionDeSobre,
  iconoNuevo,
  incluirArchivados,
  nombreNuevo,
} from './esquemas-de-edicion.js';

const esquemaDeSobre = z.object({
  nombre,
  tipo: z.enum(['gasto', 'ahorro']),
  metaCentavos: montoNoNegativo.default(centavos(0n)),
  icono: iconoDeCategoria,
  descripcion: descripcionDeSobre.optional().transform((valor) => valor ?? null),
});

const esquemaDeAsignacion = z.object({
  sobreId: id,
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
});

const esquemaDeMovimiento = z.object({
  sobreOrigenId: id,
  sobreDestinoId: id,
  montoCentavos: montoEnCentavos,
  fecha: fechaDelMovimiento,
});

const esquemaDeConsulta = z.object({ periodoId: id, incluirArchivados });

const esquemaDeEdicion = conAlMenosUnCambio({
  nombre: nombreNuevo,
  metaCentavos: montoNoNegativo.optional(),
  icono: iconoNuevo,
  descripcion: descripcionDeSobre.optional(),
  archivado: archivadoNuevo,
});

export function rutasDeSobres(repos: Repositorios): Router {
  const router = Router();

  router.post('/sobres', async (peticion, respuesta) => {
    const datos = esquemaDeSobre.parse(peticion.body);
    const sobre = await crearSobre(repos, {
      usuarioId: usuarioActual(respuesta),
      nombre: datos.nombre,
      tipo: datos.tipo,
      montoObjetivo: datos.metaCentavos,
      icono: datos.icono,
      descripcion: datos.descripcion,
    });
    respuesta.status(201).json(sobre);
  });

  router.get('/sobres', async (peticion, respuesta) => {
    const consulta = esquemaDeConsulta.parse(peticion.query);
    respuesta.json(
      await consultarSobres(repos, usuarioActual(respuesta), consulta.periodoId, {
        incluirArchivados: consulta.incluirArchivados,
      }),
    );
  });

  router.patch('/sobres/:sobreId', async (peticion, respuesta) => {
    const datos = esquemaDeEdicion.parse(peticion.body);
    await editarSobre(repos, {
      usuarioId: usuarioActual(respuesta),
      sobreId: parametro(peticion, 'sobreId'),
      ...(datos.nombre === undefined ? {} : { nombre: datos.nombre }),
      ...(datos.metaCentavos === undefined ? {} : { montoObjetivo: datos.metaCentavos }),
      ...(datos.icono === undefined ? {} : { icono: datos.icono }),
      ...(datos.descripcion === undefined ? {} : { descripcion: datos.descripcion }),
      ...(datos.archivado === undefined ? {} : { archivado: datos.archivado }),
    });
    respuesta.status(204).end();
  });

  router.delete('/sobres/:sobreId', async (peticion, respuesta) => {
    await eliminarSobre(repos, usuarioActual(respuesta), parametro(peticion, 'sobreId'));
    respuesta.status(204).end();
  });

  router.get('/sobres/:sobreId/movimientos', async (peticion, respuesta) => {
    respuesta.json(await consultarMovimientosDeSobre(repos, usuarioActual(respuesta), parametro(peticion, 'sobreId')));
  });

  router.post('/asignaciones', async (peticion, respuesta) => {
    const datos = esquemaDeAsignacion.parse(peticion.body);
    const resultado = await asignarASobre(repos, {
      usuarioId: usuarioActual(respuesta),
      sobreId: datos.sobreId,
      monto: datos.montoCentavos,
      fecha: datos.fecha,
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  router.post('/movimientos-entre-sobres', async (peticion, respuesta) => {
    const datos = esquemaDeMovimiento.parse(peticion.body);
    const resultado = await moverEntreSobres(repos, {
      usuarioId: usuarioActual(respuesta),
      sobreOrigenId: datos.sobreOrigenId,
      sobreDestinoId: datos.sobreDestinoId,
      monto: datos.montoCentavos,
      fecha: datos.fecha,
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  router.post('/movimientos-entre-sobres/:grupoId/reversa', async (peticion, respuesta) => {
    const resultado = await deshacerMovimientoEntreSobres(repos, {
      usuarioId: usuarioActual(respuesta),
      grupoId: parametro(peticion, 'grupoId'),
      claveIdempotencia: claveDeIdempotencia(peticion),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
