'use client';

import { useState } from 'react';
import { Boton } from '../atomos/boton';
import { useGuardado } from '../hooks/use-guardado';
import { HojaDeConfirmacion } from './hoja-de-confirmacion';

export type HojaDeBaja = 'eliminar' | 'archivar' | 'tiene_movimientos';

export type TextoDeLaBaja = { readonly titulo: string; readonly texto: string; readonly confirmar: string };

export type ResultadoDeBaja = { readonly tipo: 'listo' } | { readonly tipo: 'tiene_movimientos' } | { readonly tipo: 'error'; readonly mensaje: string };

type PropiedadesDeZonaDeBaja = {
  readonly archivarTexto: string;
  readonly eliminarTexto: string;
  readonly textoDe: (hoja: HojaDeBaja) => TextoDeLaBaja;
  readonly eliminar: () => Promise<ResultadoDeBaja>;
  readonly archivar: () => Promise<ResultadoDeBaja>;
  readonly alTerminar: () => void;
};

export function ZonaDeBaja({ archivarTexto, eliminarTexto, textoDe, eliminar, archivar, alTerminar }: PropiedadesDeZonaDeBaja) {
  const [hoja, setHoja] = useState<HojaDeBaja | null>(null);
  const { ocupado, error, guardar, limpiar } = useGuardado();

  function confirmar(actual: HojaDeBaja) {
    void guardar(actual === 'eliminar' ? eliminar : archivar).then((resultado) => {
      if (resultado?.tipo === 'listo') {
        alTerminar();
      } else if (resultado?.tipo === 'tiene_movimientos') {
        setHoja('tiene_movimientos');
      }
    });
  }

  function cerrar() {
    setHoja(null);
    limpiar();
  }

  const texto = hoja === null ? null : textoDe(hoja);
  return (
    <section aria-label="Quitar" className="mt-4 flex flex-col gap-2.5 border-t border-borde pt-5">
      <Boton
        variante="secundario"
        onClick={() => {
          setHoja('archivar');
        }}
      >
        {archivarTexto}
      </Boton>
      <Boton
        variante="peligro-con-borde"
        onClick={() => {
          setHoja('eliminar');
        }}
      >
        {eliminarTexto}
      </Boton>
      {hoja === null || texto === null ? null : (
        <HojaDeConfirmacion
          titulo={texto.titulo}
          confirmar={texto.confirmar}
          ocupado={ocupado}
          error={error}
          alCerrar={cerrar}
          alConfirmar={() => {
            confirmar(hoja);
          }}
        >
          {texto.texto}
        </HojaDeConfirmacion>
      )}
    </section>
  );
}
