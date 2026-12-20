'use server';

import { centavosDesdeTexto } from '@presupuestos/dominio/dinero';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { mensajeDelError } from '@/funcionalidades/registro/servicios/resultado-del-registro';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';
import { pedidoDeAsignacion, pedidoDeMovimiento } from '../servicios/pedidos-de-sobres';
import type { ResultadoDeSobres } from '../servicios/resultado-de-sobres';

const SESION_CERRADA = 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.';

const montoEnCentavos = z.string().transform((texto, contexto) => {
  const monto = centavosDesdeTexto(texto);
  if (monto === null || monto <= 0n) {
    contexto.addIssue({ code: 'custom', message: 'Monto inválido' });
    return z.NEVER;
  }
  return monto;
});

const esquemaDelGrupo = z.object({ grupoId: z.string() });

function grupoDe(datos: unknown): string | null {
  const leido = esquemaDelGrupo.safeParse(datos);
  return leido.success ? leido.data.grupoId : null;
}

const esquemaDeAsignaciones = z.array(z.object({ sobreId: z.string().min(1), montoCentavos: montoEnCentavos })).min(1);
const esquemaDeMovimiento = z.object({ origenId: z.string().min(1), destinoId: z.string().min(1), montoCentavos: montoEnCentavos });

async function enviarConSesion() {
  const sesion = await leerSesion();
  return sesion === null ? null : clienteDeLaApi(sesion.token);
}

export async function asignar(asignaciones: unknown, clave: string): Promise<ResultadoDeSobres> {
  const leidas = esquemaDeAsignaciones.safeParse(asignaciones);
  if (!leidas.success) {
    return { tipo: 'error', mensaje: mensajeDelError('DATOS_INVALIDOS', null) };
  }
  const enviar = await enviarConSesion();
  if (enviar === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const grupos: (string | null)[] = [];
  for (const asignacion of leidas.data) {
    const respuesta = await enviar(pedidoDeAsignacion(asignacion.sobreId, asignacion.montoCentavos, `${clave}-${asignacion.sobreId}`));
    if (!respuesta.ok) {
      revalidatePath('/', 'layout');
      return { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje) };
    }
    grupos.push(grupoDe(respuesta.datos));
  }
  revalidatePath('/', 'layout');
  return { tipo: 'listo', grupoId: grupos.length === 1 ? (grupos[0] ?? null) : null };
}

export async function mover(movimiento: unknown, clave: string): Promise<ResultadoDeSobres> {
  const leido = esquemaDeMovimiento.safeParse(movimiento);
  if (!leido.success) {
    return { tipo: 'error', mensaje: mensajeDelError('DATOS_INVALIDOS', null) };
  }
  const enviar = await enviarConSesion();
  if (enviar === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const respuesta = await enviar(pedidoDeMovimiento(leido.data.origenId, leido.data.destinoId, leido.data.montoCentavos, clave));
  if (!respuesta.ok) {
    return { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje) };
  }
  revalidatePath('/', 'layout');
  return { tipo: 'listo', grupoId: grupoDe(respuesta.datos) };
}

export async function deshacerMovimientoDeSobres(grupoId: string): Promise<ResultadoDeSobres> {
  const enviar = await enviarConSesion();
  if (enviar === null) {
    return { tipo: 'error', mensaje: SESION_CERRADA };
  }
  const respuesta = await enviar({ metodo: 'POST', ruta: `/movimientos-entre-sobres/${encodeURIComponent(grupoId)}/reversa`, clave: `deshacer-${grupoId}` });
  if (!respuesta.ok) {
    return { tipo: 'error', mensaje: mensajeDelError(respuesta.codigo, respuesta.mensaje) };
  }
  revalidatePath('/', 'layout');
  return { tipo: 'listo' };
}
