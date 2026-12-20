import { type Centavos, centavos, negar } from '@presupuestos/dominio/dinero';
import { fechaCorta } from '@/compartido/formato/fechas';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import type { SobreLeido } from '@/funcionalidades/sobres/esquemas/sobres';
import { ICONO_DE_SOBRE } from '@/funcionalidades/sobres/servicios/pantalla-de-sobres';
import type { PeriodoLeido, ResumenDelPeriodo } from '../esquemas/periodos';

export type FilaDelPeriodo = { readonly id: string; readonly icono: string; readonly nombre: string; readonly detalle: string; readonly monto: string };

export type DetalleDelPeriodo = {
  readonly id: string;
  readonly nombre: string;
  readonly fechas: string;
  readonly entro: string;
  readonly gastaste: string;
  readonly filas: readonly FilaDelPeriodo[];
  readonly abierto: boolean;
};

function dias(cuantos: number): string {
  return cuantos === 1 ? '1 día' : `${String(cuantos)} días`;
}

export function restoDe(periodo: PeriodoLeido): string {
  switch (periodo.estado) {
    case 'cerrado':
      return 'cerrado';
    case 'terminado':
      return 'terminó';
    case 'por_empezar':
      return 'aún no empieza';
    case 'en_curso':
      return periodo.diasQueQuedan === 0 ? 'último día' : `${periodo.diasQueQuedan === 1 ? 'queda' : 'quedan'} ${dias(periodo.diasQueQuedan)}`;
  }
}

export function rangoDe(inicia: string, termina: string): string {
  const desde = fechaCorta(inicia);
  const hasta = fechaCorta(termina);
  const mismoMes = inicia.slice(0, 7) === termina.slice(0, 7);
  return mismoMes ? `${desde.split(' ')[0] ?? desde} – ${hasta}` : `${desde} – ${hasta}`;
}

export function detalleDelPeriodo(resumen: ResumenDelPeriodo, sobres: readonly SobreLeido[]): DetalleDelPeriodo {
  const filas = [...resumen.porSobre]
    .filter((fila) => fila.gastado > 0n)
    .sort((a, b) => (a.gastado === b.gastado ? 0 : a.gastado > b.gastado ? -1 : 1))
    .map((fila): FilaDelPeriodo => {
      const leido = sobres.find((sobre) => sobre.sobre.id === fila.sobreId);
      const queda = leido?.sobre.tipo === 'gasto' ? `quedan ${montoCorto(leido.estado.disponible)} de ${montoCorto(leido.estado.asignado)}` : '';
      return { id: fila.sobreId, icono: leido?.sobre.icono ?? ICONO_DE_SOBRE, nombre: fila.nombre, detalle: queda, monto: montoConSigno(negar(fila.gastado)) };
    });
  return {
    id: resumen.periodo.id,
    nombre: resumen.periodo.nombre,
    fechas: `${rangoDe(resumen.periodo.inicia, resumen.periodo.termina)} · ${restoDe(resumen.periodo)}`,
    entro: montoConSigno(resumen.entro),
    gastaste: montoConSigno(negar(resumen.gastaste)),
    filas,
    abierto: resumen.periodo.estado !== 'cerrado',
  };
}

export function sumar(montos: readonly Centavos[]): Centavos {
  return centavos(montos.reduce<bigint>((suma, monto) => suma + monto, 0n));
}
