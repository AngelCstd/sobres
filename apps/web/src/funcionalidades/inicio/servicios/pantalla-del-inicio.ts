import { type Centavos, formatearMonto, negar } from '@presupuestos/dominio/dinero';
import { esColorDeCategoria } from '@presupuestos/dominio/categorias';
import { fechaCorta, fechaRelativa } from '@/compartido/formato/fechas';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import type { Tono } from '@/compartido/ui/tonos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import type { AvisoDelResumen, MovimientoDelResumen, ResumenDelInicio } from '../esquemas/resumen';

export type EstadoDelInicio = 'periodo_terminado' | 'asignaste_de_mas' | 'con_pendientes' | 'todo_en_orden';

export type IconoDeAviso = 'repartir' | 'alerta' | 'tarjeta' | 'sobre' | 'persona';

export interface AvisoDelInicio {
  readonly id: string;
  readonly icono: IconoDeAviso;
  readonly titulo: string;
  readonly detalle: string;
  readonly accion: string;
  readonly ruta: string;
  readonly urgente: boolean;
  readonly cobro?: Cobro;
}

export interface Cobro {
  readonly personaId: string;
  readonly nombre: string;
  readonly debe: Centavos;
}

export interface MovimientoDelInicio {
  readonly id: string;
  readonly descripcion: string;
  readonly detalle: string;
  readonly monto: string;
  readonly entra: boolean;
  readonly icono: string | null;
  readonly tono: Tono | null;
}

export interface CierreDelInicio {
  readonly titulo: string;
  readonly tituloAMedias: string;
  readonly mes: string;
  readonly detalle: string;
  readonly accion: string;
}

export interface PantallaDelInicio {
  readonly estado: EstadoDelInicio;
  readonly periodo: { readonly nombre: string; readonly resto: string };
  readonly tienes: string;
  readonly efectivoYDebito: string;
  readonly deudaDeTarjetas: string | null;
  readonly enCuentasOcultas: string | null;
  readonly cierre: CierreDelInicio | null;
  readonly avisos: readonly AvisoDelInicio[];
  readonly movimientos: readonly MovimientoDelInicio[];
  readonly cuentasParaCobrar: readonly OpcionDeCuenta[];
}

export interface OpcionDeCuenta {
  readonly valor: string;
  readonly titulo: string;
  readonly detalle?: string | undefined;
  readonly icono?: string | undefined;
}

function dias(cuantos: number): string {
  return cuantos === 1 ? '1 día' : `${String(cuantos)} días`;
}

export function restoDelPeriodo(periodo: ResumenDelInicio['periodo']): string {
  if (periodo.estado === 'terminado' || periodo.estado === 'cerrado') {
    return 'terminó';
  }
  if (periodo.estado === 'por_empezar') {
    return 'aún no empieza';
  }
  if (periodo.diasQueQuedan === 0) {
    return 'último día';
  }
  return `${periodo.diasQueQuedan === 1 ? 'queda' : 'quedan'} ${dias(periodo.diasQueQuedan)}`;
}

function cuandoPagas(diasQueQuedan: number): string {
  if (diasQueQuedan <= 0) {
    return 'pagas hoy';
  }
  if (diasQueQuedan === 1) {
    return 'pagas mañana';
  }
  return `pagas en ${dias(diasQueQuedan)}`;
}

function porcentaje(parte: Centavos, total: Centavos): string {
  if (total <= 0n) {
    return '0%';
  }
  return `${((parte * 100n) / total).toString()}%`;
}

function detalleDeLaDeuda(aviso: Extract<AvisoDelResumen, { readonly tipo: 'te_deben' }>): string {
  const partes = [aviso.descripcion, aviso.fecha === null ? null : fechaCorta(aviso.fecha)].filter((parte) => parte !== null);
  return partes.length === 0 ? 'Cuando te pague, regístralo' : partes.join(' · ');
}

function avisoDelResumen(aviso: AvisoDelResumen): AvisoDelInicio {
  switch (aviso.tipo) {
    case 'sobre_en_negativo':
      return {
        id: `negativo-${aviso.sobreId}`,
        icono: 'alerta',
        titulo: `Te pasaste en ${aviso.nombre}`,
        detalle: `Vas ${montoCorto(negar(aviso.disponible))} abajo`,
        accion: 'Cubrir',
        ruta: RUTAS.sobre(aviso.sobreId),
        urgente: true,
      };
    case 'pago_de_tarjeta':
      return {
        id: `tarjeta-${aviso.cuentaId}`,
        icono: 'tarjeta',
        titulo: `${aviso.nombre}: ${cuandoPagas(aviso.diasQueQuedan)}`,
        detalle: `Apartado ${montoCorto(aviso.apartado)} de ${montoCorto(aviso.debes)}`,
        accion: 'Apartar',
        ruta: RUTAS.cuenta(aviso.cuentaId),
        urgente: aviso.diasQueQuedan <= 1,
      };
    case 'sobre_por_acabarse':
      return {
        id: `acabarse-${aviso.sobreId}`,
        icono: 'sobre',
        titulo: `${aviso.nombre}: quedan ${montoCorto(aviso.disponible)}`,
        detalle: `Es el ${porcentaje(aviso.disponible, aviso.asignado)} de lo que le pusiste`,
        accion: 'Mover dinero',
        ruta: RUTAS.sobre(aviso.sobreId),
        urgente: false,
      };
    case 'te_deben':
      return {
        id: `deben-${aviso.cuentaId}`,
        icono: 'persona',
        titulo: `${aviso.nombre} te debe ${montoCorto(aviso.monto)}`,
        detalle: detalleDeLaDeuda(aviso),
        accion: 'Ya me pagó',
        ruta: RUTAS.cuenta(aviso.cuentaId),
        urgente: false,
        cobro: { personaId: aviso.cuentaId, nombre: aviso.nombre, debe: aviso.monto },
      };
  }
}

function avisosDelPorRepartir(porRepartir: Centavos, sinMovimientos: boolean): AvisoDelInicio[] {
  if (porRepartir < 0n) {
    return [
      {
        id: 'de-mas',
        icono: 'alerta',
        titulo: `Asignaste ${montoCorto(negar(porRepartir))} de más`,
        detalle: 'Quita dinero de algún sobre para cuadrar',
        accion: 'Ajustar',
        ruta: RUTAS.repartir,
        urgente: true,
      },
    ];
  }
  if (porRepartir > 0n) {
    return [
      {
        id: 'repartir',
        icono: 'repartir',
        titulo: `Tienes ${montoCorto(porRepartir)} sin sobre`,
        detalle: sinMovimientos ? 'Repártelo en tus sobres para empezar' : 'Dale un trabajo a cada peso',
        accion: 'Repartir',
        ruta: RUTAS.repartir,
        urgente: false,
      },
    ];
  }
  return [];
}

function mesDe(nombre: string): string {
  return (nombre.split(' ')[0] ?? nombre).toLowerCase();
}

function cierreDelPeriodo(periodo: ResumenDelInicio['periodo']): CierreDelInicio {
  const mes = mesDe(periodo.nombre);
  const sobrante =
    periodo.sobrante !== null && periodo.sobrante > 0n
      ? `Te sobraron ${montoCorto(periodo.sobrante)} en tus sobres. Ciérralo para decidir qué pasa con eso y empezar el siguiente.`
      : 'Ciérralo para decidir qué pasa con lo que quedó en tus sobres y empezar el siguiente.';
  return { titulo: `Tu periodo de ${mes} ya terminó`, tituloAMedias: `${periodo.nombre.split(' ')[0] ?? periodo.nombre} terminó y no lo has cerrado`, mes, detalle: sobrante, accion: `Cerrar ${mes}` };
}

function movimientoDelResumen(movimiento: MovimientoDelResumen, hoy: string): MovimientoDelInicio {
  const categoria = movimiento.categoria?.nombre ?? (movimiento.monto > 0n ? 'Ingreso' : undefined);
  const detalle = [categoria, movimiento.cuenta?.nombre, fechaRelativa(movimiento.fecha, hoy)].filter((parte) => parte !== undefined).join(' · ');
  const color = movimiento.categoria?.color ?? null;
  return {
    id: movimiento.transaccionId,
    descripcion: movimiento.descripcion,
    detalle,
    monto: montoConSigno(movimiento.monto),
    entra: movimiento.monto > 0n,
    icono: movimiento.categoria?.icono ?? null,
    tono: color !== null && esColorDeCategoria(color) ? color : null,
  };
}

function estadoDe(resumen: ResumenDelInicio, avisos: readonly AvisoDelInicio[]): EstadoDelInicio {
  if (resumen.periodo.estado === 'terminado') {
    return 'periodo_terminado';
  }
  if (resumen.porRepartir < 0n) {
    return 'asignaste_de_mas';
  }
  return avisos.length > 0 ? 'con_pendientes' : 'todo_en_orden';
}

export function pantallaDelInicio(resumen: ResumenDelInicio): PantallaDelInicio {
  const terminado = resumen.periodo.estado === 'terminado';
  const avisos = terminado
    ? []
    : [...avisosDelPorRepartir(resumen.porRepartir, resumen.ultimosMovimientos.length === 0), ...resumen.avisos.map(avisoDelResumen)];
  return {
    estado: estadoDe(resumen, avisos),
    periodo: { nombre: resumen.periodo.nombre, resto: restoDelPeriodo(resumen.periodo) },
    tienes: formatearMonto(resumen.dinero.tienes),
    efectivoYDebito: montoCorto(resumen.dinero.efectivoYDebito),
    deudaDeTarjetas: resumen.dinero.deudaDeTarjetas > 0n ? montoCorto(negar(resumen.dinero.deudaDeTarjetas)) : null,
    enCuentasOcultas: resumen.dinero.enCuentasOcultas !== null && resumen.dinero.enCuentasOcultas > 0n ? `+ ${montoCorto(resumen.dinero.enCuentasOcultas)} en cuentas ocultas` : null,
    cierre: terminado ? cierreDelPeriodo(resumen.periodo) : null,
    avisos,
    movimientos: resumen.ultimosMovimientos.map((movimiento) => movimientoDelResumen(movimiento, resumen.periodo.hoy)),
    cuentasParaCobrar: [],
  };
}

