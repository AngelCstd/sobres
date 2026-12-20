import type { InputHTMLAttributes } from 'react';
import { FONDO_DEL_TONO, NOMBRE_DEL_TONO, type Tono } from '../tonos';

type PropiedadesDeOpcion = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value'> & { readonly tono: Tono };

export function OpcionTono({ tono, ...resto }: PropiedadesDeOpcion) {
  return (
    <label
      className={`relative h-9 w-9 cursor-pointer rounded-pastilla border border-borde ${FONDO_DEL_TONO[tono]} has-checked:border-0 has-checked:shadow-[0_0_0_2px_var(--color-fondo),0_0_0_4px_var(--color-tinta)] has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-tinta`}
    >
      <input type="radio" value={tono} className="sr-only" {...resto} />
      <span className="sr-only">{NOMBRE_DEL_TONO[tono]}</span>
    </label>
  );
}
