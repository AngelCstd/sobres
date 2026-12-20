import type { InputHTMLAttributes } from 'react';

type PropiedadesDeCasilla = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  readonly titulo: string;
  readonly detalle: string;
};

export function Casilla({ titulo, detalle, ...resto }: PropiedadesDeCasilla) {
  return (
    <label className="flex min-h-[52px] cursor-pointer items-center gap-3 border-t border-fondo px-4 py-2.5 first:border-t-0 has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-tinta">
      <input type="checkbox" className="peer sr-only" {...resto} />
      <span
        aria-hidden="true"
        className="flex h-6 w-6 flex-none items-center justify-center rounded-lg border-2 border-casilla bg-superficie text-sm text-superficie peer-checked:border-tinta peer-checked:bg-tinta"
      >
        ✓
      </span>
      <span className="flex flex-1 flex-col">
        <span className="text-[15px] font-medium">{titulo}</span>
        <span className="text-xs text-marcador">{detalle}</span>
      </span>
    </label>
  );
}
