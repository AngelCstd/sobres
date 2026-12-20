import { ALIAS_DE_DECISION } from '@presupuestos/dominio';
import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { cerrarPeriodo, consultarVistaPreviaDelCierre } from '../servicios/cerrar-periodo.js';
import { consultarAhorroDePeriodos } from '../servicios/consultar-ahorro.js';
import { consultarPeriodos } from '../servicios/consultar-periodos.js';
import { crearPeriodo } from '../servicios/crear-periodo.js';
import { editarPeriodo } from '../servicios/editar-periodo.js';
import { conAlMenosUnCambio, nombreNuevo } from './esquemas-de-edicion.js';
import { fecha, nombre, parametro } from './esquemas.js';

const decision = z
  .enum(['cubrir', 'arrastrar', 'cubrir_con_por_repartir', 'pasar_al_siguiente_periodo'])
  .transform((valor) => ALIAS_DE_DECISION[valor] ?? 'pasar_al_siguiente_periodo');

const esquemaDeCierre = z.object({
  decisiones: z.record(z.string(), decision).default({}),
  siguiente: z
    .object({
      inicia: fecha.optional(),
      termina: fecha,
      nombre: nombre.optional(),
    })
    .optional(),
});

const esquemaDePeriodo = z.object({
  inicia: fecha,
  termina: fecha.optional(),
  nombre: nombre.optional(),
});

const esquemaDeEdicion = conAlMenosUnCambio({
  nombre: nombreNuevo,
  inicia: fecha.optional(),
  termina: fecha.optional(),
});

export function rutasDePeriodos(repos: Repositorios): Router {
  const router = Router();

  router.post('/periodos', async (peticion, respuesta) => {
    const datos = esquemaDePeriodo.parse(peticion.body);
    const periodo = await crearPeriodo(repos, {
      usuarioId: usuarioActual(respuesta),
      inicia: datos.inicia,
      termina: datos.termina ?? null,
      nombre: datos.nombre ?? null,
    });
    respuesta.status(201).json(periodo);
  });

  router.get('/periodos', async (_peticion, respuesta) => {
    respuesta.json(await consultarPeriodos(repos, usuarioActual(respuesta)));
  });

  router.get('/periodos/ahorro', async (_peticion, respuesta) => {
    respuesta.json(await consultarAhorroDePeriodos(repos, usuarioActual(respuesta)));
  });

  router.patch('/periodos/:periodoId', async (peticion, respuesta) => {
    const datos = esquemaDeEdicion.parse(peticion.body);
    const periodo = await editarPeriodo(repos, {
      usuarioId: usuarioActual(respuesta),
      periodoId: parametro(peticion, 'periodoId'),
      ...(datos.nombre === undefined ? {} : { nombre: datos.nombre }),
      ...(datos.inicia === undefined ? {} : { inicia: datos.inicia }),
      ...(datos.termina === undefined ? {} : { termina: datos.termina }),
    });
    respuesta.json(periodo);
  });

  router.post('/periodos/:periodoId/cierre', async (peticion, respuesta) => {
    const datos = esquemaDeCierre.parse(peticion.body ?? {});
    const resultado = await cerrarPeriodo(repos, {
      usuarioId: usuarioActual(respuesta),
      periodoId: parametro(peticion, 'periodoId'),
      decisiones: new Map(Object.entries(datos.decisiones)),
      siguiente:
        datos.siguiente === undefined
          ? null
          : { inicia: datos.siguiente.inicia ?? null, termina: datos.siguiente.termina, nombre: datos.siguiente.nombre ?? null },
    });
    respuesta.status(200).json(resultado);
  });

  router.get('/periodos/:periodoId/cierre/vista-previa', async (peticion, respuesta) => {
    respuesta.json(await consultarVistaPreviaDelCierre(repos, usuarioActual(respuesta), parametro(peticion, 'periodoId')));
  });

  return router;
}
