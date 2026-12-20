import { OpcionTono } from '../atomos/opcion-tono';
import { TONOS, type Tono } from '../tonos';

type PropiedadesDeSelector = {
  readonly nombre: string;
  readonly valor: Tono | null;
  readonly alCambiar: (tono: Tono) => void;
};

export function SelectorDeTono({ nombre, valor, alCambiar }: PropiedadesDeSelector) {
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 px-1 text-sm font-medium text-tenue">Color</legend>
      <div className="flex flex-wrap gap-2.5">
        {TONOS.map((tono) => (
          <OpcionTono
            key={tono}
            tono={tono}
            name={nombre}
            checked={tono === valor}
            onChange={() => {
              alCambiar(tono);
            }}
          />
        ))}
      </div>
    </fieldset>
  );
}
