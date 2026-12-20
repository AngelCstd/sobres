import { OpcionPastilla } from '../atomos/opcion-pastilla';

type Opcion<V extends string> = { readonly valor: V; readonly texto: string };

type PropiedadesDeGrupo<V extends string> = {
  readonly leyenda: string;
  readonly nombre: string;
  readonly opciones: readonly Opcion<V>[];
  readonly valor: V | null;
  readonly alCambiar: (valor: V) => void;
  readonly columnas?: 2 | 3;
};

export function GrupoDePastillas<V extends string>({ leyenda, nombre, opciones, valor, alCambiar, columnas = 2 }: PropiedadesDeGrupo<V>) {
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 px-1 text-sm font-medium text-tenue">{leyenda}</legend>
      <div className={`grid gap-2 ${columnas === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {opciones.map((opcion) => (
          <OpcionPastilla
            key={opcion.valor}
            name={nombre}
            value={opcion.valor}
            texto={opcion.texto}
            checked={opcion.valor === valor}
            onChange={() => {
              alCambiar(opcion.valor);
            }}
          />
        ))}
      </div>
    </fieldset>
  );
}
