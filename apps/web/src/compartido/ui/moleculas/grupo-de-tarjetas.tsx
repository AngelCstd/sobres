import { OpcionTarjeta } from '../atomos/opcion-tarjeta';

type Opcion<V extends string> = { readonly valor: V; readonly titulo: string; readonly texto: string };

type PropiedadesDeGrupo<V extends string> = {
  readonly leyenda: string;
  readonly nombre: string;
  readonly opciones: readonly Opcion<V>[];
  readonly valor: V | null;
  readonly alCambiar: (valor: V) => void;
};

export function GrupoDeTarjetas<V extends string>({ leyenda, nombre, opciones, valor, alCambiar }: PropiedadesDeGrupo<V>) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1.5 px-1 text-sm font-medium text-tenue">{leyenda}</legend>
      {opciones.map((opcion) => (
        <OpcionTarjeta
          key={opcion.valor}
          name={nombre}
          value={opcion.valor}
          titulo={opcion.titulo}
          texto={opcion.texto}
          checked={opcion.valor === valor}
          onChange={() => {
            alCambiar(opcion.valor);
          }}
        />
      ))}
    </fieldset>
  );
}
