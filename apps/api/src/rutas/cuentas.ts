import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { consultarCuentas } from '../servicios/consultar-cuentas.js';
import { consultarMovimientosDeCuenta } from '../servicios/consultar-movimientos-de-cuenta.js';
import { crearCuenta } from '../servicios/crear-cuenta.js';
import { editarCuenta, eliminarCuenta, TIPOS_DE_CUENTA_EDITABLES } from '../servicios/editar-cuentas.js';
import { diaDelMes, iconoDeCategoria, nombre, parametro } from './esquemas.js';
import { archivadoNuevo, conAlMenosUnCambio, esquemaDeListado, iconoNuevo, nombreNuevo } from './esquemas-de-edicion.js';

const esquemaDeCuenta = z.object({
  nombre,
  tipo: z.enum([...TIPOS_DE_CUENTA_EDITABLES, 'inversion']),
  oculta: z.boolean().default(false),
  diaDeCorte: diaDelMes.nullish().transform((dia) => dia ?? null),
  diaLimite: diaDelMes.nullish().transform((dia) => dia ?? null),
  icono: iconoDeCategoria,
});

const esquemaDeEdicion = conAlMenosUnCambio({
  nombre: nombreNuevo,
  icono: iconoNuevo,
  oculta: z.boolean().optional(),
  archivado: archivadoNuevo,
});

export function rutasDeCuentas(repos: Repositorios): Router {
  const router = Router();

  router.post('/cuentas', async (peticion, respuesta) => {
    const { tipo, ...datos } = esquemaDeCuenta.parse(peticion.body);
    const esInversion = tipo === 'inversion';
    respuesta
      .status(201)
      .json(await crearCuenta(repos, { ...datos, tipo: esInversion ? 'efectivo' : tipo, esInversion, usuarioId: usuarioActual(respuesta) }));
  });

  router.get('/cuentas', async (peticion, respuesta) => {
    const opciones = esquemaDeListado.parse(peticion.query);
    respuesta.json(await consultarCuentas(repos, usuarioActual(respuesta), opciones));
  });

  router.patch('/cuentas/:cuentaId', async (peticion, respuesta) => {
    const datos = esquemaDeEdicion.parse(peticion.body);
    await editarCuenta(repos, {
      usuarioId: usuarioActual(respuesta),
      cuentaId: parametro(peticion, 'cuentaId'),
      tiposPermitidos: TIPOS_DE_CUENTA_EDITABLES,
      ...(datos.nombre === undefined ? {} : { nombre: datos.nombre }),
      ...(datos.icono === undefined ? {} : { icono: datos.icono }),
      ...(datos.oculta === undefined ? {} : { oculta: datos.oculta }),
      ...(datos.archivado === undefined ? {} : { archivada: datos.archivado }),
    });
    respuesta.status(204).end();
  });

  router.delete('/cuentas/:cuentaId', async (peticion, respuesta) => {
    await eliminarCuenta(repos, usuarioActual(respuesta), parametro(peticion, 'cuentaId'), TIPOS_DE_CUENTA_EDITABLES);
    respuesta.status(204).end();
  });

  router.get('/cuentas/:cuentaId/movimientos', async (peticion, respuesta) => {
    respuesta.json(
      await consultarMovimientosDeCuenta(repos, usuarioActual(respuesta), parametro(peticion, 'cuentaId')),
    );
  });

  return router;
}
