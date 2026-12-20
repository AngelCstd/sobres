import { type Centavos, centavos, formatearMonto, negar } from '@presupuestos/dominio/dinero';
import type { PagoDemo, ParteDemo } from './onboarding';

export const RESTO = 'resto';

type MontoDeParte = Centavos | typeof RESTO;

export type ParteBorrador =
  | {
      readonly tipo: 'gasto';
      readonly monto: MontoDeParte;
      readonly sobreId: string;
      readonly categoriaId: string | null;
      readonly nota: string;
    }
  | {
      readonly tipo: 'prestamo';
      readonly monto: MontoDeParte;
      readonly sobreId: string;
      readonly personaId: string;
      readonly nota: string;
    };

export type EncabezadoDePago = {
  readonly total: Centavos;
  readonly cuentaId: string;
  readonly fecha: string;
  readonly descripcion: string;
};

export type BorradorDePago = EncabezadoDePago & { readonly partes: readonly ParteBorrador[] };

export type AccionDeBorrador =
  | { readonly tipo: 'editarEncabezado'; readonly encabezado: EncabezadoDePago }
  | { readonly tipo: 'guardarParte'; readonly indice: number | null; readonly parte: ParteBorrador }
  | { readonly tipo: 'quitarParte'; readonly indice: number };

export function borradorNuevo(encabezado: EncabezadoDePago, primera: ParteBorrador): BorradorDePago {
  return { ...encabezado, partes: [primera] };
}

function sumar(montos: readonly bigint[]): Centavos {
  return centavos(montos.reduce<bigint>((suma, monto) => suma + monto, 0n));
}

function fijos(partes: readonly ParteBorrador[], excepto: number | null): Centavos {
  return sumar(partes.flatMap((parte, indice) => (indice === excepto || parte.monto === RESTO ? [] : [parte.monto])));
}

export function loQueQueda(borrador: BorradorDePago, excepto: number | null = null): Centavos {
  const queda = borrador.total - fijos(borrador.partes, excepto);
  return centavos(queda > 0n ? queda : 0n);
}

export function montoDeLaParte(borrador: BorradorDePago, indice: number): Centavos {
  const parte = borrador.partes[indice];
  if (parte === undefined) {
    return centavos(0n);
  }
  return parte.monto === RESTO ? loQueQueda(borrador, indice) : parte.monto;
}

export function faltante(borrador: BorradorDePago): Centavos {
  const repartido = sumar(borrador.partes.map((_, indice) => montoDeLaParte(borrador, indice)));
  return centavos(borrador.total - repartido);
}

export function tramosRepartidos(borrador: BorradorDePago, tramos: number): number {
  const falta = faltante(borrador);
  const repartido = borrador.total - (falta > 0n ? falta : 0n);
  let llenos = 0;
  while (llenos < tramos && borrador.total > 0n && BigInt(llenos + 1) * borrador.total <= repartido * BigInt(tramos)) {
    llenos += 1;
  }
  return llenos;
}

export function hayParteConResto(borrador: BorradorDePago, excepto: number | null = null): boolean {
  return borrador.partes.some((parte, indice) => indice !== excepto && parte.monto === RESTO);
}

export function editarBorrador(borrador: BorradorDePago, accion: AccionDeBorrador): BorradorDePago {
  switch (accion.tipo) {
    case 'editarEncabezado':
      return { ...borrador, ...accion.encabezado };
    case 'guardarParte': {
      if (accion.parte.monto === RESTO && hayParteConResto(borrador, accion.indice)) {
        return borrador;
      }
      const { indice } = accion;
      if (indice === null) {
        return { ...borrador, partes: [...borrador.partes, accion.parte] };
      }
      return { ...borrador, partes: borrador.partes.map((parte, posicion) => (posicion === indice ? accion.parte : parte)) };
    }
    case 'quitarParte':
      if (borrador.partes.length <= 1) {
        return borrador;
      }
      return { ...borrador, partes: borrador.partes.filter((_, posicion) => posicion !== accion.indice) };
  }
}

export const AYUDA_DEL_PRESTAMO_CON_TARJETA = 'Se suma a lo que debes de la tarjeta; no sale de ningún sobre.';

export function prestamoSinSobre(cuentaId: string, tarjetas: readonly string[] = []): boolean {
  return cuentaId !== '' && tarjetas.includes(cuentaId);
}

export function problemasDelBorrador(borrador: BorradorDePago, tarjetas: readonly string[] = []): readonly string[] {
  const sinSobre = prestamoSinSobre(borrador.cuentaId, tarjetas);
  const problemas: string[] = [];
  if (borrador.total <= 0n) {
    problemas.push('Escribe cuánto gastaste.');
  }
  if (borrador.descripcion.trim() === '') {
    problemas.push('Escribe qué fue.');
  }
  if (borrador.cuentaId === '') {
    problemas.push('Elige con qué pagaste.');
  }
  if (borrador.partes.some((parte) => parte.sobreId === '' && !(sinSobre && parte.tipo === 'prestamo'))) {
    problemas.push('Elige de qué sobre sale cada parte.');
  }
  const falta = faltante(borrador);
  if (borrador.total > 0n && falta > 0n) {
    problemas.push(`Faltan ${formatearMonto(falta)} por repartir.`);
  }
  if (falta < 0n) {
    problemas.push(`Las partes suman ${formatearMonto(negar(falta))} de más.`);
  }
  if (borrador.total > 0n && borrador.partes.some((_, indice) => montoDeLaParte(borrador, indice) === 0n)) {
    problemas.push('Hay una parte en $0.00. Quítala o ponle cuánto fue.');
  }
  return problemas;
}

export function aPagoDemo(borrador: BorradorDePago, id: string): PagoDemo {
  const partes = borrador.partes.map((parte, indice): ParteDemo => ({ ...parte, monto: montoDeLaParte(borrador, indice) }));
  return { id, cuentaId: borrador.cuentaId, descripcion: borrador.descripcion.trim(), fecha: borrador.fecha, partes };
}

export function partesFijas(borrador: BorradorDePago): Centavos {
  return fijos(borrador.partes, null);
}

export function errorDelMontoDeParte(monto: Centavos | null, disponible: Centavos): string | null {
  return monto !== null && monto > disponible ? `Solo quedan ${formatearMonto(disponible)} por repartir.` : null;
}

export function errorDelTotal(total: Centavos, fijas: Centavos): string | null {
  return total < fijas ? `Tus partes ya suman ${formatearMonto(fijas)}. Sube el total o ajusta las partes.` : null;
}
