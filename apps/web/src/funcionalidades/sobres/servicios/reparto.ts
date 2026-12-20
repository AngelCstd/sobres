import { type Centavos, centavos, leerMonto } from '@presupuestos/dominio/dinero';
import { montoCorto } from '@/compartido/formato/montos';
import type { SobreLeido } from '../esquemas/sobres';
import { ICONO_DE_SOBRE } from './pantalla-de-sobres';

export type SobreARepartir = {
  readonly id: string;
  readonly tipo: 'gasto' | 'ahorro';
  readonly nombre: string;
  readonly icono: string;
  readonly falta: Centavos;
  readonly tiene: Centavos;
};

export type Reparto = { readonly sinSobre: Centavos; readonly sobres: readonly SobreARepartir[]; readonly montos: Readonly<Record<string, string>> };

export function repartoNuevo(sobres: readonly SobreLeido[]): Reparto {
  const sinSobre = sobres.find((fila) => fila.sobre.tipo === 'por_repartir')?.estado.saldo ?? centavos(0n);
  const aRepartir = sobres.flatMap(({ sobre, estado }): SobreARepartir[] => {
    if (sobre.tipo === 'gasto') {
      return [{ id: sobre.id, tipo: 'gasto', nombre: sobre.nombre, icono: sobre.icono ?? ICONO_DE_SOBRE, falta: estado.falta, tiene: estado.asignado }];
    }
    if (sobre.tipo === 'ahorro') {
      return [{ id: sobre.id, tipo: 'ahorro', nombre: sobre.nombre, icono: sobre.icono ?? ICONO_DE_SOBRE, falta: estado.falta, tiene: estado.aportadoEstePeriodo }];
    }
    return [];
  });
  return { sinSobre, sobres: aRepartir, montos: {} };
}

export function montoDe(reparto: Reparto, sobreId: string): Centavos {
  const leido = leerMonto((reparto.montos[sobreId] ?? '').trim());
  return leido === null || leido < 0n ? centavos(0n) : leido;
}

export function repartido(reparto: Reparto): Centavos {
  return centavos(reparto.sobres.reduce<bigint>((suma, sobre) => suma + montoDe(reparto, sobre.id), 0n));
}

export function quedaPorRepartir(reparto: Reparto): Centavos {
  return centavos(reparto.sinSobre - repartido(reparto));
}

export function hayMontosInvalidos(reparto: Reparto): boolean {
  return Object.values(reparto.montos).some((texto) => texto.trim() !== '' && leerMonto(texto.trim()) === null);
}

export type AccionDelReparto = { readonly tipo: 'escribir'; readonly sobreId: string; readonly texto: string } | { readonly tipo: 'llenarEnOrden' };

function sinCentavosDeMas(monto: Centavos): string {
  return montoCorto(monto).replace('$', '');
}

export function avanzarReparto(reparto: Reparto, accion: AccionDelReparto): Reparto {
  if (accion.tipo === 'escribir') {
    return { ...reparto, montos: { ...reparto.montos, [accion.sobreId]: accion.texto } };
  }
  let queda: bigint = reparto.sinSobre;
  const montos: Record<string, string> = {};
  for (const sobre of reparto.sobres) {
    const pon = sobre.falta < queda ? sobre.falta : queda;
    montos[sobre.id] = pon > 0n ? sinCentavosDeMas(centavos(pon)) : '';
    queda -= pon > 0n ? pon : 0n;
  }
  return { ...reparto, montos };
}

export function textoDelSobreARepartir(sobre: SobreARepartir): string {
  return sobre.falta <= 0n ? 'Ya está lleno ✓' : `Le faltan ${montoCorto(sobre.falta)} · tiene ${montoCorto(sobre.tiene)}`;
}

export function asignacionesDe(reparto: Reparto): { readonly sobreId: string; readonly monto: Centavos }[] {
  return reparto.sobres.flatMap((sobre) => {
    const monto = montoDe(reparto, sobre.id);
    return monto > 0n ? [{ sobreId: sobre.id, monto }] : [];
  });
}
