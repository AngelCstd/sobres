'use client';

import { Boton } from '@/compartido/ui/atomos/boton';
import { ListaDeOpciones } from '@/compartido/ui/moleculas/lista-de-opciones';
import type { OpcionDelCatalogo } from '../servicios/catalogo-del-pago';

type PropiedadesDeEleccion = {
  readonly leyenda: string;
  readonly personas: readonly OpcionDelCatalogo[];
  readonly valor: string;
  readonly mensajeDeError: string | undefined;
  readonly alCambiar: (personaId: string) => void;
  readonly alPedirNueva: () => void;
};

export function EleccionDePersona({ leyenda, personas, valor, mensajeDeError, alCambiar, alPedirNueva }: PropiedadesDeEleccion) {
  return (
    <div className="flex flex-col gap-2">
      {personas.length === 0 ? (
        <div className="flex flex-col gap-1 px-1">
          <span className="text-sm font-medium text-tenue">{leyenda}</span>
          <p className="m-0 rounded-control bg-aviso px-4 py-3 text-sm text-aviso-texto">Aún no tienes a nadie.</p>
          {mensajeDeError !== undefined && <span className="text-sm text-peligro-texto">{mensajeDeError}</span>}
        </div>
      ) : (
        <ListaDeOpciones leyenda={leyenda} nombre="persona-visible" opciones={personas} valor={valor} alCambiar={alCambiar} mensajeDeError={mensajeDeError} />
      )}
      <Boton variante="punteado" tamano="mediano" onClick={alPedirNueva}>
        + Nueva persona
      </Boton>
    </div>
  );
}
