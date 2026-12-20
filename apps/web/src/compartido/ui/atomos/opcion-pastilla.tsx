import type { InputHTMLAttributes } from 'react';

type PropiedadesDeOpcion = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { readonly texto: string };

export function OpcionPastilla({ texto, className = '', ...resto }: PropiedadesDeOpcion) {
  return (
    <label className={`relative flex h-11 cursor-pointer items-center justify-center rounded-pastilla border border-borde bg-superficie px-4 text-[15px] font-medium has-checked:border-tinta has-checked:bg-tinta has-checked:text-superficie has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinta ${className}`}>
      <input type="radio" className="sr-only" {...resto} />
      {texto}
    </label>
  );
}
