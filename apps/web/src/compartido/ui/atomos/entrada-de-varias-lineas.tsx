import type { TextareaHTMLAttributes } from 'react';

type PropiedadesDeEntradaDeVariasLineas = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  readonly conError?: boolean;
};

export function EntradaDeVariasLineas({ conError = false, rows = 2, className = '', ...resto }: PropiedadesDeEntradaDeVariasLineas) {
  return (
    <textarea
      rows={rows}
      aria-invalid={conError || undefined}
      className={`min-h-16 w-full resize-none rounded-control border border-borde bg-superficie px-[18px] py-3.5 text-[15px] outline-none placeholder:text-marcador focus-visible:border-tinta ${className}`}
      {...resto}
    />
  );
}
