import { useId } from 'react';
import type { GrupoDeIconos } from '@/compartido/iconos/catalogo-de-iconos';
import { OpcionIcono } from '../atomos/opcion-icono';
import type { Tono } from '../tonos';

type PropiedadesDeSelector = {
  readonly nombre: string;
  readonly grupos: readonly GrupoDeIconos[];
  readonly valor: string | null;
  readonly tono?: Tono | null;
  readonly leyenda?: string;
  readonly alCambiar: (icono: string) => void;
};

export function SelectorDeIcono({ nombre, grupos, valor, tono = null, leyenda = 'Ícono', alCambiar }: PropiedadesDeSelector) {
  const id = useId();
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 px-1 text-sm font-medium text-tenue">{leyenda}</legend>
      <div className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-control border border-borde bg-superficie p-3">
        {grupos.map((grupo) => (
          <div key={grupo.nombre} role="group" aria-labelledby={`${id}-${grupo.nombre}`} className="flex flex-col gap-2">
            <p id={`${id}-${grupo.nombre}`} className="m-0 text-xs font-semibold text-tenue">
              {grupo.nombre}
            </p>
            <div className="grid grid-cols-6 gap-2">
              {grupo.iconos.map((icono) => (
                <OpcionIcono
                  key={icono}
                  icono={icono}
                  tono={tono}
                  name={nombre}
                  checked={icono === valor}
                  onChange={() => {
                    alCambiar(icono);
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
