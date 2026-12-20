import { Router } from 'express';
import { z } from 'zod';
import { usuarioActual } from '../autenticacion.js';
import type { Repositorios } from '../repositorios/index.js';
import { registrarSaldoInicial } from '../servicios/registrar-saldo-inicial.js';
import { claveDeIdempotencia, fechaDelMovimiento, id, montoConSigno } from './esquemas.js';

const esquemaDeSaldoInicial = z.object({
  fecha: fechaDelMovimiento,
  saldos: z.array(z.object({ cuentaId: id, montoCentavos: montoConSigno })).min(1),
});

export function rutasDeSaldoInicial(repos: Repositorios): Router {
  const router = Router();

  router.post('/saldo-inicial', async (peticion, respuesta) => {
    const datos = esquemaDeSaldoInicial.parse(peticion.body);
    const resultado = await registrarSaldoInicial(repos, {
      usuarioId: usuarioActual(respuesta),
      fecha: datos.fecha,
      descripcion: 'Saldo inicial',
      notas: null,
      claveIdempotencia: claveDeIdempotencia(peticion),
      saldos: datos.saldos.map((saldo) => ({ cuentaId: saldo.cuentaId, monto: saldo.montoCentavos })),
    });
    respuesta.status(201).json(resultado);
  });

  return router;
}
