import type { ButtonHTMLAttributes } from 'react';

type PropiedadesDeAreaTocable = ButtonHTMLAttributes<HTMLButtonElement>;

export function AreaTocable({ className = '', type = 'button', ...resto }: PropiedadesDeAreaTocable) {
  return (
    <button
      type={type}
      className={`text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta disabled:opacity-50 ${className}`}
      {...resto}
    />
  );
}
