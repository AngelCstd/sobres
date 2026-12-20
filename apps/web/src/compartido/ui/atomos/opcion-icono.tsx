import type { InputHTMLAttributes } from 'react';
import { FONDO_DEL_TONO, type Tono } from '../tonos';

type PropiedadesDeOpcion = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'checked'> & {
  readonly icono: string;
  readonly tono?: Tono | null;
  readonly checked: boolean;
};

export function OpcionIcono({ icono, tono = null, checked, ...resto }: PropiedadesDeOpcion) {
  const fondo = checked ? `border-2 border-tinta ${tono === null ? 'bg-fondo' : FONDO_DEL_TONO[tono]}` : 'border border-borde bg-superficie';
  return (
    <label
      className={`flex h-11 cursor-pointer items-center justify-center rounded-[14px] text-xl has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinta ${fondo}`}
    >
      <input type="radio" value={icono} checked={checked} className="sr-only" {...resto} />
      {icono}
    </label>
  );
}
