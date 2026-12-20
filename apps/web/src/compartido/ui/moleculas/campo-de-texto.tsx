import { type InputHTMLAttributes, type ReactNode, useId } from 'react';
import { Entrada } from '../atomos/entrada';
import { Etiqueta } from '../atomos/etiqueta';

type PropiedadesDeCampo = InputHTMLAttributes<HTMLInputElement> & {
  readonly etiqueta: string;
  readonly conError?: boolean;
  readonly idDelError?: string;
  readonly accesorio?: ReactNode;
  readonly ayuda?: string;
  readonly mensajeDeError?: string | undefined;
};

export function CampoDeTexto({
  etiqueta,
  conError = false,
  idDelError,
  accesorio,
  ayuda,
  mensajeDeError,
  className = '',
  ...resto
}: PropiedadesDeCampo) {
  const id = useId();
  const idDeAyuda = `${id}-ayuda`;
  const idDeMensaje = `${id}-error`;
  const marcado = conError || mensajeDeError !== undefined;
  const descritoPor = mensajeDeError !== undefined ? idDeMensaje : conError ? idDelError : ayuda !== undefined ? idDeAyuda : undefined;
  const espacioDelAccesorio = accesorio === undefined ? 'pr-4' : 'pr-14';
  return (
    <div className="flex flex-col gap-1.5">
      <Etiqueta htmlFor={id}>{etiqueta}</Etiqueta>
      <div className="relative">
        <Entrada id={id} conError={marcado} aria-describedby={descritoPor} className={`${espacioDelAccesorio} ${className}`} {...resto} />
        {accesorio !== undefined && <div className="absolute top-1.5 right-1.5">{accesorio}</div>}
      </div>
      {mensajeDeError !== undefined ? (
        <p id={idDeMensaje} className="m-0 px-1 text-[13px] text-peligro-texto">
          {mensajeDeError}
        </p>
      ) : (
        ayuda !== undefined && (
          <p id={idDeAyuda} className="m-0 px-1 text-[13px] text-marcador">
            {ayuda}
          </p>
        )
      )}
    </div>
  );
}
