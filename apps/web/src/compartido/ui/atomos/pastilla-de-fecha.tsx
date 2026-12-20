import type { InputHTMLAttributes } from 'react';

type PropiedadesDePastilla = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  readonly texto: string;
  readonly etiqueta: string;
};

export function PastillaDeFecha({ texto, etiqueta, ...resto }: PropiedadesDePastilla) {
  return (
    <label className="relative inline-flex h-9 shrink-0 items-center rounded-pastilla border border-borde bg-superficie px-3.5 text-[13px] font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinta">
      <span aria-hidden="true">{texto}</span>
      <input type="date" aria-label={`${etiqueta}: ${texto}`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" {...resto} />
    </label>
  );
}
