import type { Centavos } from '@presupuestos/dominio/dinero';

export function porcentaje(parte: Centavos, total: Centavos): string {
  if (total <= 0n || parte <= 0n) {
    return '0';
  }
  const valor = (parte * 100n) / total;
  return (valor > 100n ? 100n : valor).toString();
}
