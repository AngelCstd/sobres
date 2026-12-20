'use client';

import { Boton } from '@/compartido/ui/atomos/boton';
import { useState } from 'react';
import { OpcionCategoria } from '@/compartido/ui/atomos/opcion-categoria';
import type { CategoriaDemo } from '../servicios/onboarding';

const VISIBLES = 5;

type PropiedadesDeSelector = {
  readonly categorias: readonly CategoriaDemo[];
  readonly valor: string;
  readonly alCambiar: (categoriaId: string) => void;
  readonly alPedirNueva?: (() => void) | undefined;
};

function BotonDeNueva({ alPedirNueva }: { readonly alPedirNueva: () => void }) {
  return (
    <Boton variante="secundario" tamano="chico" onClick={alPedirNueva}>
      + Nueva categoría
    </Boton>
  );
}

export function SelectorDeCategoria({ categorias, valor, alCambiar, alPedirNueva }: PropiedadesDeSelector) {
  const [todas, setTodas] = useState(false);
  const visibles = todas ? categorias : categorias.slice(0, VISIBLES);

  if (categorias.length === 0) {
    return alPedirNueva === undefined ? (
      <p className="m-0 rounded-control bg-aviso px-4 py-3 text-sm text-aviso-texto">
        Aún no tienes categorías. Te ayudan a ver en qué se va tu dinero; puedes crearlas después.
      </p>
    ) : (
      <div className="flex flex-col items-start gap-2 rounded-control bg-aviso px-4 py-3">
        <p className="m-0 text-sm text-aviso-texto">Aún no tienes categorías. Te ayudan a ver en qué se va tu dinero.</p>
        <BotonDeNueva alPedirNueva={alPedirNueva} />
      </div>
    );
  }
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 px-1 text-sm font-medium text-tenue">
        Categoría <span className="font-normal text-marcador">(opcional)</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {visibles.map((categoria) => (
          <OpcionCategoria
            key={categoria.id}
            name="categoria-visible"
            nombre={categoria.nombre}
            icono={categoria.icono}
            tono={categoria.tono}
            checked={categoria.id === valor}
            onChange={() => {
              alCambiar(categoria.id);
            }}
          />
        ))}
        {!todas && categorias.length > VISIBLES && (
          <Boton
            variante="secundario"
            tamano="chico"
            onClick={() => {
              setTodas(true);
            }}
          >
            Ver todas ({categorias.length}) ›
          </Boton>
        )}
        {alPedirNueva === undefined ? null : <BotonDeNueva alPedirNueva={alPedirNueva} />}
        {valor !== '' && (
          <Boton
            variante="fantasma"
            tamano="chico"
            onClick={() => {
              alCambiar('');
            }}
          >
            Sin categoría
          </Boton>
        )}
      </div>
    </fieldset>
  );
}
