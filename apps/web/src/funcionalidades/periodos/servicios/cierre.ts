import { type Centavos, centavos, negar } from '@presupuestos/dominio/dinero';
import { fechaCorta } from '@/compartido/formato/fechas';
import { montoCorto } from '@/compartido/formato/montos';
import type { SobreLeido } from '@/funcionalidades/sobres/esquemas/sobres';
import { ICONO_DE_SOBRE } from '@/funcionalidades/sobres/servicios/pantalla-de-sobres';
import { type AvanceDelCierre, type Decision, esquemaDelAvance, type PeriodoLeido, type ResumenDelPeriodo, type VistaPrevia } from '../esquemas/periodos';

export const PASOS_DEL_CIERRE = 4;

export type DatosDelCierre = {
  readonly periodo: PeriodoLeido;
  readonly resumen: ResumenDelPeriodo;
  readonly vista: VistaPrevia;
  readonly sobres: readonly SobreLeido[];
};

export type Siguiente = NonNullable<AvanceDelCierre['siguiente']>;

export type AccionDelCierre =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'atras' }
  | { readonly tipo: 'ir'; readonly paso: number }
  | { readonly tipo: 'decidir'; readonly sobreId: string; readonly decision: Decision }
  | { readonly tipo: 'elegirSiguiente'; readonly siguiente: Siguiente }
  | { readonly tipo: 'escribir'; readonly termina?: string; readonly nombre?: string };

export function avanceNuevo(periodoId: string): AvanceDelCierre {
  return { periodoId, paso: 1, decisiones: {}, siguiente: null, termina: '', nombre: '' };
}

function acotar(paso: number): number {
  return Math.min(PASOS_DEL_CIERRE, Math.max(1, paso));
}

export function avanzarCierre(avance: AvanceDelCierre, accion: AccionDelCierre): AvanceDelCierre {
  switch (accion.tipo) {
    case 'avanzar':
      return { ...avance, paso: acotar(avance.paso + 1) };
    case 'atras':
      return { ...avance, paso: acotar(avance.paso - 1) };
    case 'ir':
      return { ...avance, paso: acotar(accion.paso) };
    case 'decidir':
      return { ...avance, decisiones: { ...avance.decisiones, [accion.sobreId]: accion.decision } };
    case 'elegirSiguiente':
      return { ...avance, siguiente: accion.siguiente };
    case 'escribir':
      return { ...avance, termina: accion.termina ?? avance.termina, nombre: accion.nombre ?? avance.nombre };
  }
}

export function claveDelCierre(usuarioId: string): string {
  return `presupuestos:cierre:${usuarioId}`;
}

export function leerAvance(texto: string | null, periodoId: string | null): AvanceDelCierre | null {
  if (texto === null) {
    return null;
  }
  try {
    const leido = esquemaDelAvance.safeParse(JSON.parse(texto));
    return leido.success && (periodoId === null || leido.data.periodoId === periodoId) ? leido.data : null;
  } catch {
    return null;
  }
}

function sumar(montos: readonly Centavos[]): Centavos {
  return centavos(montos.reduce<bigint>((suma, monto) => suma + monto, 0n));
}

const MES = new Intl.DateTimeFormat('es-MX', { month: 'long', timeZone: 'UTC' });

export function nombreDelMes(dia: string): string {
  return MES.format(new Date(`${dia}T00:00:00Z`));
}

export function corto(nombre: string): string {
  return nombre.split(' ')[0]?.toLocaleLowerCase('es-MX') ?? nombre;
}

export type OpcionDeSiguiente = { readonly valor: Siguiente; readonly texto: string; readonly termina: string; readonly nombre: string };

export function opcionesDeSiguiente(vista: VistaPrevia): OpcionDeSiguiente[] {
  const sugerido = vista.siguienteSugerido;
  const mes = nombreDelMes(sugerido.inicia);
  const quincena: OpcionDeSiguiente[] = sugerido.inicia.endsWith('-01')
    ? [{ valor: 'quincena', texto: `1ª quincena de ${mes}`, termina: `${sugerido.inicia.slice(0, 8)}15`, nombre: `1ª quincena de ${mes}` }]
    : [];
  return [{ valor: 'sugerido', texto: `${sugerido.nombre} completo`, termina: sugerido.termina, nombre: sugerido.nombre }, ...quincena, { valor: 'otras', texto: 'Otras fechas', termina: '', nombre: '' }];
}

export function siguienteElegido(avance: AvanceDelCierre, vista: VistaPrevia): { readonly termina: string; readonly nombre: string | null } | null {
  if (avance.siguiente === 'otras') {
    return avance.termina === '' || avance.termina < vista.siguienteSugerido.inicia ? null : { termina: avance.termina, nombre: avance.nombre.trim() === '' ? null : avance.nombre.trim() };
  }
  const opcion = opcionesDeSiguiente(vista).find((elegida) => elegida.valor === avance.siguiente);
  return opcion === undefined ? null : { termina: opcion.termina, nombre: opcion.nombre };
}

export function faltanDecisiones(avance: AvanceDelCierre, vista: VistaPrevia): boolean {
  return vista.negativos.some((negativo) => avance.decisiones[negativo.sobreId] === undefined);
}

export function cuerpoDelCierre(avance: AvanceDelCierre, vista: VistaPrevia): Readonly<Record<string, unknown>> | null {
  const siguiente = siguienteElegido(avance, vista);
  if (siguiente === null || faltanDecisiones(avance, vista)) {
    return null;
  }
  const decisiones = Object.fromEntries(vista.negativos.map((negativo) => [negativo.sobreId, avance.decisiones[negativo.sobreId]]));
  return { decisiones, siguiente: siguiente.nombre === null ? { termina: siguiente.termina } : siguiente };
}

export function quedaPorRepartir(avance: AvanceDelCierre, vista: VistaPrevia): Centavos {
  const cubiertos = vista.negativos.filter((negativo) => avance.decisiones[negativo.sobreId] === 'cubrir').map((negativo) => negativo.monto);
  return sumar([vista.porRepartirConSobrantes, ...cubiertos]);
}

export type FilaDelCierre = { readonly id: string; readonly icono: string; readonly nombre: string; readonly detalle: string; readonly monto: string };

export type PasosDelCierre = {
  readonly titulo: string;
  readonly mes: string;
  readonly comoTeFue: readonly { readonly etiqueta: string; readonly valor: string }[];
  readonly regresan: readonly FilaDelCierre[];
  readonly seQuedan: readonly FilaDelCierre[];
  readonly negativos: readonly FilaDelCierre[];
  readonly siguiente: readonly OpcionDeSiguiente[];
  readonly inicia: string;
};

function iconoDe(sobres: readonly SobreLeido[], sobreId: string): string {
  return sobres.find((fila) => fila.sobre.id === sobreId)?.sobre.icono ?? ICONO_DE_SOBRE;
}

export function pasosDelCierre(datos: DatosDelCierre): PasosDelCierre {
  const ahorros = datos.sobres.filter((fila) => fila.sobre.tipo === 'ahorro');
  return {
    titulo: `Cerrar ${corto(datos.periodo.nombre)}`,
    mes: corto(datos.periodo.nombre),
    comoTeFue: [
      { etiqueta: 'Entró', valor: montoCorto(datos.resumen.entro) },
      { etiqueta: 'Gastaste', valor: montoCorto(datos.resumen.gastaste) },
      { etiqueta: 'Ahorraste', valor: montoCorto(datos.vista.ahorraste ?? sumar(ahorros.map((fila) => fila.estado.aportadoEstePeriodo))) },
      { etiqueta: 'Te sobró en sobres', valor: montoCorto(sumar(datos.vista.sobrantes.map((sobrante) => sobrante.monto))) },
    ],
    regresan: datos.vista.sobrantes.map((sobrante) => ({ id: sobrante.sobreId, icono: iconoDe(datos.sobres, sobrante.sobreId), nombre: sobrante.nombre, detalle: 'Te sobró', monto: montoCorto(sobrante.monto) })),
    seQuedan: ahorros.map((fila) => ({ id: fila.sobre.id, icono: fila.sobre.icono ?? ICONO_DE_SOBRE, nombre: fila.sobre.nombre, detalle: 'Ahorro', monto: montoCorto(fila.estado.acumulado) })),
    negativos: datos.vista.negativos.map((negativo) => ({
      id: negativo.sobreId,
      icono: iconoDe(datos.sobres, negativo.sobreId),
      nombre: negativo.nombre,
      detalle: `Gastaste ${montoCorto(negar(negativo.monto))} más de lo que metiste`,
      monto: montoCorto(negativo.monto),
    })),
    siguiente: opcionesDeSiguiente(datos.vista),
    inicia: datos.vista.siguienteSugerido.inicia,
  };
}

export function textoDeLasFechas(inicia: string, termina: string): string {
  return `Del ${fechaCorta(inicia)} al ${fechaCorta(termina)}`;
}

export const MENSAJES_DEL_CIERRE: Readonly<Record<string, { readonly paso: number; readonly mensaje: string }>> = {
  FALTA_DECISION_DE_NEGATIVO: { paso: 3, mensaje: 'Falta decidir qué hacemos con un sobre en negativo.' },
  PERIODO_NO_CONTIGUO: { paso: 4, mensaje: 'El siguiente periodo tiene que empezar justo después de este.' },
  PERIODO_YA_CERRADO: { paso: 4, mensaje: 'Este periodo ya estaba cerrado.' },
};
