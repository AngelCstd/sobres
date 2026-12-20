import { FilaDeOpcion } from '../atomos/fila-de-opcion';

type Opcion = { readonly valor: string; readonly titulo: string; readonly detalle?: string | undefined };

type PropiedadesDeLista = {
  readonly leyenda: string;
  readonly nombre: string;
  readonly opciones: readonly Opcion[];
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly mensajeDeError?: string | undefined;
};

export function ListaDeOpciones({ leyenda, nombre, opciones, valor, alCambiar, mensajeDeError }: PropiedadesDeLista) {
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 px-1 text-sm font-medium text-tenue">{leyenda}</legend>
      <div className={`overflow-hidden rounded-[20px] border bg-superficie ${mensajeDeError === undefined ? 'border-borde' : 'border-peligro'}`}>
        {opciones.map((opcion) => (
          <FilaDeOpcion
            key={opcion.valor}
            name={nombre}
            value={opcion.valor}
            titulo={opcion.titulo}
            detalle={opcion.detalle}
            checked={opcion.valor === valor}
            onChange={() => {
              alCambiar(opcion.valor);
            }}
          />
        ))}
      </div>
      {mensajeDeError !== undefined && <p className="m-0 px-1 text-[13px] text-peligro-texto">{mensajeDeError}</p>}
    </fieldset>
  );
}
