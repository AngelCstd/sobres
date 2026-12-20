import type { FormHTMLAttributes } from 'react';

type PropiedadesDeFormulario = FormHTMLAttributes<HTMLFormElement>;

export function Formulario({ noValidate = true, className = 'flex flex-col gap-3.5', ...resto }: PropiedadesDeFormulario) {
  return <form noValidate={noValidate} className={className} {...resto} />;
}
