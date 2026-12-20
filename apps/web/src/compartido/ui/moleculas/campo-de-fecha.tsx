'use client';

import { type InputHTMLAttributes, useId, useState } from 'react';
import { fechaLarga } from '@/compartido/formato/fechas';
import { Entrada } from '../atomos/entrada';
import { Etiqueta } from '../atomos/etiqueta';

type PropiedadesDeFecha = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue'> & {
  readonly etiqueta: string;
  readonly defaultValue?: string;
  readonly mensajeDeError?: string | undefined;
};

export function CampoDeFecha({ etiqueta, defaultValue = '', mensajeDeError, onChange, ...resto }: PropiedadesDeFecha) {
  const id = useId();
  const idDeMensaje = `${id}-error`;
  const [valor, setValor] = useState(defaultValue);
  const texto = fechaLarga(valor);
  return (
    <div className="flex flex-col gap-1.5">
      <Etiqueta htmlFor={id}>{etiqueta}</Etiqueta>
      <div
        className={`relative flex h-14 w-full min-w-0 items-center rounded-control border bg-superficie px-[18px] text-base focus-within:border-tinta ${mensajeDeError === undefined ? 'border-borde' : 'border-peligro'}`}
      >
        <span aria-hidden="true" className={texto === '' ? 'text-marcador' : 'text-tinta'}>
          {texto === '' ? 'Elegir fecha' : texto}
        </span>
        <Entrada
          id={id}
          type="date"
          variante="fecha-encima"
          lang="es-MX"
          value={valor}
          conError={mensajeDeError !== undefined}
          aria-describedby={mensajeDeError === undefined ? undefined : idDeMensaje}
          onChange={(evento) => {
            setValor(evento.target.value);
            onChange?.(evento);
          }}
          {...resto}
        />
      </div>
      {mensajeDeError === undefined ? null : (
        <p id={idDeMensaje} className="m-0 px-1 text-[13px] text-peligro-texto">
          {mensajeDeError}
        </p>
      )}
    </div>
  );
}
