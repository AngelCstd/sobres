import { type Centavos, formatearMonto } from '@presupuestos/dominio/dinero';

const MENOS = '−';

export function montoCorto(monto: Centavos): string {
  const completo = formatearMonto(monto).replace(/\.00$/, '');
  return completo.startsWith('-') ? `${MENOS}${completo.slice(1)}` : completo;
}

export function montoConSigno(monto: Centavos): string {
  const corto = montoCorto(monto);
  return monto > 0n ? `+${corto}` : corto;
}
