import type { EnviarALaApi } from '@/compartido/api/contrato';
import type { PeriodoDemo } from '@/funcionalidades/onboarding/servicios/onboarding';

export type ResultadoDeCrearPeriodo = { readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string };

const MENSAJES: Readonly<Record<string, string>> = {
  SIN_CONEXION: 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.',
  NO_AUTENTICADO: 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.',
  HAY_UN_PERIODO_ABIERTO: 'Ya tienes un periodo abierto. Ciérralo antes de empezar otro.',
};

function errorDe(codigo: string | null, mensaje: string | null): ResultadoDeCrearPeriodo {
  return { tipo: 'error', mensaje: (codigo === null ? undefined : MENSAJES[codigo]) ?? mensaje ?? 'Algo falló del otro lado. Inténtalo otra vez.' };
}

export async function crearPeriodo(enviar: EnviarALaApi, periodo: PeriodoDemo): Promise<ResultadoDeCrearPeriodo> {
  const inicio = await enviar({ metodo: 'POST', ruta: '/inicio' });
  if (!inicio.ok) {
    return errorDe(inicio.codigo, inicio.mensaje);
  }
  const creado = await enviar({ metodo: 'POST', ruta: '/periodos', cuerpo: { nombre: periodo.nombre, inicia: periodo.inicia, termina: periodo.termina } });
  return creado.ok ? { tipo: 'listo' } : errorDe(creado.codigo, creado.mensaje);
}
