import type { InputHTMLAttributes } from 'react';
import type { Tono } from '../tonos';
import { PastillaDeCategoria } from './pastilla-de-categoria';

type PropiedadesDeOpcion = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked'> & {
  readonly nombre: string;
  readonly icono: string;
  readonly tono: Tono;
  readonly checked: boolean;
};

export function OpcionCategoria({ nombre, icono, tono, checked, ...resto }: PropiedadesDeOpcion) {
  return (
    <label className="cursor-pointer rounded-pastilla has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinta">
      <input type="radio" checked={checked} aria-label={nombre} className="sr-only" {...resto} />
      <PastillaDeCategoria nombre={nombre} icono={icono} tono={tono} activa={checked} />
    </label>
  );
}
