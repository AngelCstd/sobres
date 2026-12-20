import { type TextareaHTMLAttributes, useId } from 'react';
import { EntradaDeVariasLineas } from '../atomos/entrada-de-varias-lineas';
import { Etiqueta } from '../atomos/etiqueta';

type PropiedadesDeArea = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  readonly etiqueta: string;
  readonly mensajeDeError?: string | undefined;
};

export function AreaDeTexto({ etiqueta, mensajeDeError, ...resto }: PropiedadesDeArea) {
  const id = useId();
  const idDelError = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Etiqueta htmlFor={id}>{etiqueta}</Etiqueta>
      <EntradaDeVariasLineas
        id={id}
        conError={mensajeDeError !== undefined}
        aria-describedby={mensajeDeError === undefined ? undefined : idDelError}
        {...resto}
      />
      {mensajeDeError !== undefined && (
        <p id={idDelError} className="m-0 px-1 text-[13px] text-peligro-texto">
          {mensajeDeError}
        </p>
      )}
    </div>
  );
}
