import type { InputHTMLAttributes } from 'react';

type PropiedadesDeFila = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  readonly titulo: string;
  readonly detalle?: string | undefined;
};

export function FilaDeOpcion({ titulo, detalle, ...resto }: PropiedadesDeFila) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 border-t border-fondo px-4 py-2.5 first:border-t-0 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-tinta">
      <span className="flex flex-col">
        <span className="text-base font-medium">{titulo}</span>
        {detalle !== undefined && <span className="text-xs text-marcador">{detalle}</span>}
      </span>
      <input type="radio" className="peer sr-only" {...resto} />
      <span
        aria-hidden="true"
        className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-pastilla border-2 border-casilla text-[13px] text-superficie peer-checked:border-tinta peer-checked:bg-tinta"
      >
        ✓
      </span>
    </label>
  );
}
