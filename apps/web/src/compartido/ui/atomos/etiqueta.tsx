import type { LabelHTMLAttributes } from 'react';

type PropiedadesDeEtiqueta = LabelHTMLAttributes<HTMLLabelElement> & { readonly htmlFor: string };

export function Etiqueta({ className = '', ...resto }: PropiedadesDeEtiqueta) {
  return <label className={`px-1 text-sm font-medium text-tenue ${className}`} {...resto} />;
}
