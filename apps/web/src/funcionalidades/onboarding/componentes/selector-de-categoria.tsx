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
};

export function SelectorDeCategoria({ categorias, valor, alCambiar }: PropiedadesDeSelector) {
  const [todas, setTodas] = useState(false);
  const visibles = todas ? categorias : categorias.slice(0, VISIBLES);

  if (categorias.length === 0) {
    return (
      <p className="m-0 rounded-control bg-aviso px-4 py-3 text-sm text-aviso-texto">
        Aún no tienes categorías. Te ayudan a ver en qué se va tu dinero; puedes crearlas después.
      </p>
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
