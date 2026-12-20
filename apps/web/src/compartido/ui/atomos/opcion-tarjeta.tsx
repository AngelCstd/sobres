import type { InputHTMLAttributes } from 'react';

type PropiedadesDeOpcion = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  readonly titulo: string;
  readonly texto: string;
};

export function OpcionTarjeta({ titulo, texto, ...resto }: PropiedadesDeOpcion) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-control border border-borde bg-superficie px-4 py-3.5 has-checked:border-2 has-checked:border-tinta has-checked:px-[15px] has-checked:py-[13px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinta">
      <input type="radio" className="peer sr-only" {...resto} />
      <span aria-hidden="true" className="mt-0.5 h-5 w-5 flex-none rounded-pastilla border-2 border-casilla peer-checked:border-[6px] peer-checked:border-tinta" />
      <span className="flex flex-col">
        <span className="text-base font-semibold">{titulo}</span>
        <span className="mt-0.5 text-sm leading-snug text-tenue">{texto}</span>
      </span>
    </label>
  );
}
