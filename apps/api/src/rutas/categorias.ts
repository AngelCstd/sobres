import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { consultarCategorias } from '../servicios/consultar-categorias.js';
import { crearCuenta } from '../servicios/crear-cuenta.js';
import { editarCuenta, eliminarCuenta, TIPOS_DE_CATEGORIA_EDITABLES } from '../servicios/editar-cuentas.js';
import { colorDeCategoria, iconoDeCategoria, id, nombre, parametro } from './esquemas.js';
import { archivadoNuevo, colorNuevo, conAlMenosUnCambio, iconoNuevo, incluirArchivados, nombreNuevo } from './esquemas-de-edicion.js';

const esquemaDeCategoria = z.object({ nombre, color: colorDeCategoria, icono: iconoDeCategoria });
const esquemaDeConsulta = z.object({ periodoId: id, incluirArchivados });
const esquemaDeEdicion = conAlMenosUnCambio({
  nombre: nombreNuevo,
  color: colorNuevo,
  icono: iconoNuevo,
  archivado: archivadoNuevo,
});

export function rutasDeCategorias(repos: Repositorios): Router {
  const router = Router();

  router.post('/categorias', async (peticion, respuesta) => {
    const datos = esquemaDeCategoria.parse(peticion.body);
    respuesta
      .status(201)
      .json(
        await crearCuenta(repos, {
          nombre: datos.nombre,
          tipo: 'gasto',
          color: datos.color,
          icono: datos.icono,
          usuarioId: usuarioActual(respuesta),
        }),
      );
  });

  router.get('/categorias', async (peticion, respuesta) => {
    const consulta = esquemaDeConsulta.parse(peticion.query);
    respuesta.json(
      await consultarCategorias(repos, usuarioActual(respuesta), consulta.periodoId, {
        incluirArchivados: consulta.incluirArchivados,
      }),
    );
  });

  router.patch('/categorias/:categoriaId', async (peticion, respuesta) => {
    const datos = esquemaDeEdicion.parse(peticion.body);
    await editarCuenta(repos, {
      usuarioId: usuarioActual(respuesta),
      cuentaId: parametro(peticion, 'categoriaId'),
      tiposPermitidos: TIPOS_DE_CATEGORIA_EDITABLES,
      ...(datos.nombre === undefined ? {} : { nombre: datos.nombre }),
      ...(datos.color === undefined ? {} : { color: datos.color }),
      ...(datos.icono === undefined ? {} : { icono: datos.icono }),
      ...(datos.archivado === undefined ? {} : { archivada: datos.archivado }),
    });
    respuesta.status(204).end();
  });

  router.delete('/categorias/:categoriaId', async (peticion, respuesta) => {
    await eliminarCuenta(repos, usuarioActual(respuesta), parametro(peticion, 'categoriaId'), TIPOS_DE_CATEGORIA_EDITABLES);
    respuesta.status(204).end();
  });

  return router;
}
