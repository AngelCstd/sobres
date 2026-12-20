import { type Centavos, centavos } from '@presupuestos/dominio/dinero';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import type { AhorroDelPeriodo } from '../esquemas/periodos';
import type { PeriodoAnterior } from './leer-periodos';

export type FilaDePeriodoAnterior = { readonly id: string; readonly href: string; readonly nombre: string; readonly detalle: string; readonly balance: string; readonly positivo: boolean };

export type PeriodosAnteriores = {
  readonly filas: readonly FilaDePeriodoAnterior[];
  readonly barras: readonly { readonly mes: string; readonly entro: string; readonly gastaste: string }[];
  readonly ahorro: { readonly total: string; readonly barras: readonly { readonly mes: string; readonly alto: string; readonly etiqueta: string | null }[] } | null;
};

const MES_CORTO = new Intl.DateTimeFormat('es-MX', { month: 'short', timeZone: 'UTC' });

function mesCorto(dia: string): string {
  return MES_CORTO.format(new Date(`${dia}T00:00:00Z`)).replace('.', '');
}

function montoMuyCorto(monto: Centavos): string {
  const pesos = monto / 100n;
  const negativo = pesos < 0n;
  const absoluto = negativo ? -pesos : pesos;
  const texto = absoluto >= 1000n ? `$${(absoluto / 1000n).toString()}.${((absoluto % 1000n) / 100n).toString()}k` : `$${absoluto.toString()}`;
  return negativo ? `−${texto}` : texto;
}

function proporcion(monto: Centavos, mayor: Centavos): string {
  return `${(mayor === 0n ? 0n : (monto * 100n) / mayor).toString()}%`;
}

export function ahorroAcumulado(ahorro: readonly AhorroDelPeriodo[]): PeriodosAnteriores['ahorro'] {
  const ultimo = ahorro.at(-1);
  if (ultimo === undefined) {
    return null;
  }
  const recientes = ahorro.slice(-6);
  const mayor = recientes.reduce<bigint>((maximo, periodo) => (periodo.acumulado > maximo ? periodo.acumulado : maximo), 0n);
  return {
    total: montoCorto(ultimo.acumulado),
    barras: recientes.map((periodo, indice) => ({
      mes: mesCorto(periodo.inicia),
      alto: proporcion(periodo.acumulado > 0n ? periodo.acumulado : centavos(0n), centavos(mayor)),
      etiqueta: indice === recientes.length - 1 ? montoMuyCorto(periodo.acumulado) : null,
    })),
  };
}

export function periodosAnteriores(periodos: readonly PeriodoAnterior[], ahorro: readonly AhorroDelPeriodo[] = []): PeriodosAnteriores {
  const filas = periodos.map((periodo): FilaDePeriodoAnterior => {
    const entro = periodo.resumen?.entro ?? centavos(0n);
    const gastaste = periodo.resumen?.gastaste ?? centavos(0n);
    const balance = centavos(entro - gastaste);
    return {
      id: periodo.id,
      href: `${RUTAS.detalleDelPeriodo}/${encodeURIComponent(periodo.id)}`,
      nombre: periodo.nombre,
      detalle: periodo.resumen === null ? 'Sin datos' : `Entró ${montoCorto(entro)} · gastaste ${montoCorto(gastaste)}`,
      balance: montoConSigno(balance),
      positivo: balance >= 0n,
    };
  });
  const ultimos = [...periodos].slice(0, 6).reverse();
  const mayor = ultimos.reduce<bigint>((maximo, periodo) => {
    const entro = periodo.resumen?.entro ?? 0n;
    const gastaste = periodo.resumen?.gastaste ?? 0n;
    return [maximo, entro, gastaste].reduce((a, b) => (a > b ? a : b));
  }, 0n);
  const barras = ultimos.map((periodo) => ({
    mes: mesCorto(periodo.inicia),
    entro: proporcion(periodo.resumen?.entro ?? centavos(0n), centavos(mayor)),
    gastaste: proporcion(periodo.resumen?.gastaste ?? centavos(0n), centavos(mayor)),
  }));
  return { filas, barras, ahorro: ahorroAcumulado(ahorro) };
}
