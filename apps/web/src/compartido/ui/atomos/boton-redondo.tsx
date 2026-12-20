import type { ButtonHTMLAttributes } from 'react';

type PropiedadesDeBotonRedondo = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & {
  readonly etiqueta: string;
  readonly variante?: 'con-borde' | 'discreto' | 'avatar' | 'capturar';
};

const VARIANTES = {
  'con-borde': 'h-11 w-11 rounded-pastilla border border-borde bg-superficie text-tinta',
  discreto: 'h-11 w-11 rounded-xl text-tenue',
  avatar: 'h-11 w-11 rounded-pastilla bg-tinta text-superficie text-[17px] font-bold',
  capturar: 'h-14 w-14 rounded-pastilla bg-tinta text-superficie shadow-[0_6px_18px_rgba(20,20,20,0.25)]',
} as const;

export function BotonRedondo({ etiqueta, variante = 'con-borde', className = '', type = 'button', ...resto }: PropiedadesDeBotonRedondo) {
  return (
    <button
      type={type}
      aria-label={etiqueta}
      className={`flex shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta ${VARIANTES[variante]} ${className}`}
      {...resto}
    />
  );
}
