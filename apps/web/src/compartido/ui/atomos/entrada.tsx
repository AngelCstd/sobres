import type { InputHTMLAttributes } from 'react';

export type VarianteDeEntrada = 'normal' | 'cifra' | 'discreta' | 'caja' | 'fecha-encima';

type PropiedadesDeEntrada = InputHTMLAttributes<HTMLInputElement> & {
  readonly conError?: boolean;
  readonly variante?: VarianteDeEntrada;
};

const VARIANTES: Readonly<Record<VarianteDeEntrada, string>> = {
  normal:
    'h-14 w-full min-w-0 appearance-none rounded-control border bg-superficie pl-[18px] text-base [&::-webkit-date-and-time-value]:text-left',
  cifra: 'h-14 w-full bg-transparent text-center text-5xl font-bold tracking-tight placeholder:text-casilla',
  discreta: 'h-9 w-full bg-transparent text-center text-[15px] placeholder:text-marcador',
  'fecha-encima': 'absolute inset-0 h-full w-full min-w-0 cursor-pointer appearance-none opacity-0 [-webkit-appearance:none]',
  caja: 'h-11 w-28 shrink-0 rounded-control border bg-superficie px-3 text-right text-[15px] font-semibold',
};

function bordeDe(variante: VarianteDeEntrada, conError: boolean): string {
  if (variante === 'fecha-encima') {
    return '';
  }
  if (variante !== 'normal' && variante !== 'caja') {
    return conError ? 'text-peligro-texto' : '';
  }
  return conError ? 'border-peligro' : 'border-borde focus-visible:border-tinta';
}

export function Entrada({ conError = false, variante = 'normal', className = '', ...resto }: PropiedadesDeEntrada) {
  return (
    <input
      aria-invalid={conError || undefined}
      className={`text-tinta outline-none placeholder:text-marcador focus-visible:outline-none ${VARIANTES[variante]} ${bordeDe(variante, conError)} ${className}`}
      {...resto}
    />
  );
}
