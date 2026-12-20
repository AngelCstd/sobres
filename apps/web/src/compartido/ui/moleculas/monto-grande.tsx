import { useId } from 'react';
import { Entrada } from '../atomos/entrada';
import { IconoLapiz } from '../atomos/iconos';

type PropiedadesDelMonto = {
  readonly etiqueta: string;
  readonly nombre?: string;
  readonly valor?: string;
  readonly inicial?: string;
  readonly alCambiar?: (valor: string) => void;
  readonly descripcion?: { readonly nombre: string; readonly placeholder: string; readonly etiqueta: string; readonly inicial?: string };
  readonly ayuda?: string;
  readonly mensajeDeError?: string | undefined;
};

export function MontoGrande({ etiqueta, nombre = 'monto', valor, inicial, alCambiar, descripcion, ayuda, mensajeDeError }: PropiedadesDelMonto) {
  const id = useId();
  const controlado = valor === undefined ? (inicial === undefined ? {} : { defaultValue: inicial }) : { value: valor, onChange: (evento: { readonly target: { readonly value: string } }) => alCambiar?.(evento.target.value) };
  return (
    <div className="flex flex-col items-center gap-1.5 py-1 text-center">
      <span className="flex w-full items-center justify-center gap-2.5">
        <Entrada
          variante="cifra"
          name={nombre}
          aria-label={etiqueta}
          inputMode="decimal"
          autoComplete="off"
          placeholder="$0.00"
          conError={mensajeDeError !== undefined}
          aria-describedby={mensajeDeError === undefined ? undefined : `${id}-error`}
          className="max-w-[260px]"
          {...controlado}
        />
        <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pastilla border border-borde bg-superficie">
          <IconoLapiz tamano={18} />
        </span>
      </span>
      {descripcion === undefined ? null : (
        <Entrada variante="discreta" name={descripcion.nombre} aria-label={descripcion.etiqueta} placeholder={descripcion.placeholder} defaultValue={descripcion.inicial} autoComplete="off" />
      )}
      {ayuda === undefined ? null : <span className="text-[13px] text-tenue">{ayuda}</span>}
      {mensajeDeError === undefined ? null : (
        <span id={`${id}-error`} className="text-[13px] text-peligro-texto">
          {mensajeDeError}
        </span>
      )}
    </div>
  );
}
