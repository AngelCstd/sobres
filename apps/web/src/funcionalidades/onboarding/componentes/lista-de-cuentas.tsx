import { formatearMonto, negar } from '@presupuestos/dominio/dinero';
import type { CuentaDemo } from '../servicios/onboarding';
import { textoDelTipo } from '../servicios/textos-del-onboarding';

function detalleDe(cuenta: CuentaDemo): string {
  switch (cuenta.tipo) {
    case 'efectivo':
      return formatearMonto(cuenta.saldo);
    case 'tarjeta':
      return `Debes ${formatearMonto(cuenta.deuda)}`;
    case 'persona':
      if (cuenta.meDebe > 0n) {
        return `Te debe ${formatearMonto(cuenta.meDebe)}`;
      }
      return cuenta.meDebe < 0n ? `Le debes ${formatearMonto(negar(cuenta.meDebe))}` : 'A mano';
    case 'ingreso':
      return 'Fuente de ingreso';
  }
}

export function ListaDeCuentas({ cuentas }: { readonly cuentas: readonly CuentaDemo[] }) {
  if (cuentas.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Cuentas que creaste" className="m-0 list-none overflow-hidden rounded-[20px] border border-borde bg-superficie p-0">
      {cuentas.map((cuenta) => (
        <li key={cuenta.id} className="flex min-h-14 items-center justify-between gap-3 border-t border-fondo px-4 py-2.5 first:border-t-0">
          <span className="flex flex-col">
            <span className="text-base font-medium">{cuenta.nombre}</span>
            <span className="text-xs text-marcador">{textoDelTipo(cuenta.tipo).texto}</span>
          </span>
          <span className="text-sm text-tenue">{detalleDe(cuenta)}</span>
        </li>
      ))}
    </ul>
  );
}
