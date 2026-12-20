import express, { type Express } from 'express';
import { exigirSesion, type VerificarToken } from './autenticacion.js';
import { manejarErrores } from './errores-http.js';
import type { Repositorios } from './repositorios/index.js';
import { rutasDeAjustes } from './rutas/ajustes.js';
import { rutasDeCategorias } from './rutas/categorias.js';
import { rutasDeCuentas } from './rutas/cuentas.js';
import { rutasDeGastos } from './rutas/gastos.js';
import { rutasDeHistorial } from './rutas/historial.js';
import { rutasDeInicio } from './rutas/inicio.js';
import { rutasDeIngresos } from './rutas/ingresos.js';
import { rutasDeInversiones } from './rutas/inversiones.js';
import { rutasDePagos } from './rutas/pagos.js';
import { rutasDePeriodos } from './rutas/periodos.js';
import { rutasDePersonas } from './rutas/personas.js';
import { rutasDeResumen } from './rutas/resumen.js';
import { rutasDeSaldoInicial } from './rutas/saldo-inicial.js';
import { rutasDeSobres } from './rutas/sobres.js';
import { rutasDeTarjetas } from './rutas/tarjetas.js';
import { rutasDeTransacciones } from './rutas/transacciones.js';
import { rutasDeTransferencias } from './rutas/transferencias.js';

export interface Dependencias {
  readonly repos: Repositorios;
  readonly verificarToken: VerificarToken;
}

export function crearApp(dependencias: Dependencias): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('json replacer', (_clave: string, valor: unknown) => (typeof valor === 'bigint' ? valor.toString() : valor));
  app.use(express.json());

  app.get('/salud', (_peticion, respuesta) => {
    respuesta.json({ ok: true });
  });

  app.use(exigirSesion(dependencias.verificarToken));
  app.use(rutasDeInicio(dependencias.repos));
  app.use(rutasDeCuentas(dependencias.repos));
  app.use(rutasDeCategorias(dependencias.repos));
  app.use(rutasDeSaldoInicial(dependencias.repos));
  app.use(rutasDeGastos(dependencias.repos));
  app.use(rutasDePagos(dependencias.repos));
  app.use(rutasDeIngresos(dependencias.repos));
  app.use(rutasDeSobres(dependencias.repos));
  app.use(rutasDeTransferencias(dependencias.repos));
  app.use(rutasDeTarjetas(dependencias.repos));
  app.use(rutasDePersonas(dependencias.repos));
  app.use(rutasDePeriodos(dependencias.repos));
  app.use(rutasDeResumen(dependencias.repos));
  app.use(rutasDeTransacciones(dependencias.repos));
  app.use(rutasDeHistorial(dependencias.repos));
  app.use(rutasDeAjustes(dependencias.repos));
  app.use(rutasDeInversiones(dependencias.repos));
  app.use(manejarErrores);

  return app;
}
