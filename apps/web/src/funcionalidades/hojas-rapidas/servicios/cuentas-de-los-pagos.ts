import type { SobreLeido, TarjetaLeida } from '@/funcionalidades/sobres/esquemas/sobres';

export type CuentaDelPago = { readonly id: string; readonly nombre: string };

export function cuentasDeLosPagos(sobres: readonly SobreLeido[], tarjetas: readonly TarjetaLeida[]): Readonly<Record<string, CuentaDelPago>> {
  return Object.fromEntries(
    sobres.flatMap(({ sobre }) => {
      const tarjeta = sobre.tipo === 'pago_tarjeta' ? tarjetas.find((cuenta) => cuenta.id === sobre.cuentaTarjetaId) : undefined;
      return tarjeta === undefined ? [] : [[sobre.id, { id: tarjeta.id, nombre: tarjeta.nombre }]];
    }),
  );
}
