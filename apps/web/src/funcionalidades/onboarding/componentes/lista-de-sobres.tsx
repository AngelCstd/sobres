import { formatearMonto } from '@presupuestos/dominio/dinero';
import type { SobreDemo } from '../servicios/onboarding';

export function ListaDeSobres({ sobres }: { readonly sobres: readonly SobreDemo[] }) {
  if (sobres.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Sobres que creaste" className="m-0 list-none overflow-hidden rounded-[20px] border border-borde bg-superficie p-0">
      {sobres.map((sobre) => (
        <li key={sobre.id} className="flex min-h-14 items-center justify-between gap-3 border-t border-fondo px-4 py-2.5 first:border-t-0">
          <span className="flex flex-col">
            <span className="text-base font-medium">{sobre.nombre}</span>
            <span className="text-xs text-marcador">
              {sobre.tipo === 'gasto' ? 'Para gastar' : 'Para ahorrar'} · meta {formatearMonto(sobre.meta)}
            </span>
          </span>
          <span className="text-sm text-tenue">{formatearMonto(sobre.asignado)}</span>
        </li>
      ))}
    </ul>
  );
}
