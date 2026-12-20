import { type ReactNode, useId, useState } from 'react';
import { AreaTocable } from '../atomos/area-tocable';
import { IconoCheck, IconoFlecha } from '../atomos/iconos';
import { HojaInferior } from './hoja-inferior';

export type OpcionEnHoja = {
  readonly valor: string;
  readonly titulo: string;
  readonly detalle?: string | undefined;
  readonly nota?: string | undefined;
  readonly icono?: string | undefined;
};

type PropiedadesDelSelector = {
  readonly etiqueta: string;
  readonly tituloDeLaHoja?: string;
  readonly opciones: readonly OpcionEnHoja[];
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly mostrar?: (opcion: OpcionEnHoja) => string;
  readonly opcional?: boolean;
  readonly ayuda?: string;
  readonly mensajeDeError?: string | undefined;
  readonly pie?: (cerrar: () => void) => ReactNode;
};

function conIcono(opcion: OpcionEnHoja): string {
  return opcion.icono === undefined ? opcion.titulo : `${opcion.icono} ${opcion.titulo}`;
}

export function SelectorEnHoja(propiedades: PropiedadesDelSelector) {
  const { etiqueta, opciones, valor, alCambiar, mostrar = conIcono, opcional = false, ayuda, mensajeDeError, pie } = propiedades;
  const [abierta, setAbierta] = useState(false);
  const id = useId();
  const elegida = opciones.find((opcion) => opcion.valor === valor);
  const cerrar = () => {
    setAbierta(false);
  };
  const borde = mensajeDeError === undefined ? 'border-borde' : 'border-peligro';
  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-etiqueta`} className="px-1 text-sm font-medium text-tenue">
        {etiqueta}
        {opcional ? <span className="font-normal text-marcador"> (opcional)</span> : null}
      </span>
      <AreaTocable
        aria-labelledby={`${id}-etiqueta ${id}-valor`}
        aria-haspopup="dialog"
        aria-invalid={mensajeDeError === undefined ? undefined : true}
        aria-describedby={mensajeDeError === undefined ? undefined : `${id}-error`}
        onClick={() => {
          setAbierta(true);
        }}
        className={`flex min-h-14 items-center justify-between gap-2.5 rounded-control border bg-superficie px-[18px] text-base ${borde}`}
      >
        <span id={`${id}-valor`} className={`min-w-0 truncate ${elegida === undefined ? 'text-marcador' : ''}`}>
          {elegida === undefined ? 'Elegir…' : mostrar(elegida)}
        </span>
        <IconoFlecha tamano={16} className="shrink-0 rotate-90 text-marcador" />
      </AreaTocable>
      {mensajeDeError === undefined ? null : (
        <p id={`${id}-error`} className="m-0 px-1 text-[13px] text-peligro-texto">
          {mensajeDeError}
        </p>
      )}
      {ayuda === undefined || mensajeDeError !== undefined ? null : <p className="m-0 px-1 text-[13px] text-marcador">{ayuda}</p>}
      {abierta ? (
        <HojaInferior titulo={propiedades.tituloDeLaHoja ?? etiqueta} alCerrar={cerrar}>
          <ul className="m-0 flex max-h-[50vh] list-none flex-col overflow-y-auto rounded-3xl border border-borde bg-superficie p-0">
            {opciones.map((opcion) => (
              <li key={opcion.valor} className="border-t border-fondo first:border-t-0">
                <AreaTocable
                  aria-current={opcion.valor === valor ? 'true' : undefined}
                  onClick={() => {
                    alCambiar(opcion.valor);
                    cerrar();
                  }}
                  className="flex min-h-16 w-full items-center gap-3 px-4 py-3"
                >
                  {opcion.icono === undefined ? null : (
                    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo text-lg">
                      {opcion.icono}
                    </span>
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <b className="truncate text-[15px] font-semibold">{opcion.titulo}</b>
                    {opcion.detalle === undefined || opcion.detalle === '' ? null : <span className="truncate text-[13px] text-tenue">{opcion.detalle}</span>}
                    {opcion.nota === undefined || opcion.nota === '' ? null : <span className="truncate text-xs text-marcador">{opcion.nota}</span>}
                  </span>
                  {opcion.valor === valor ? <IconoCheck tamano={18} /> : <IconoFlecha tamano={16} className="text-marcador" />}
                </AreaTocable>
              </li>
            ))}
          </ul>
          {pie?.(cerrar)}
        </HojaInferior>
      ) : null}
    </div>
  );
}
