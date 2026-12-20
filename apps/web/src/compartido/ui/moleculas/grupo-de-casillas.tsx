import { Casilla } from '../atomos/casilla';

type Elemento = {
  readonly clave: string;
  readonly titulo: string;
  readonly detalle: string;
  readonly marcado: boolean;
  readonly bloqueado: boolean;
};

type PropiedadesDeGrupo = {
  readonly titulo: string;
  readonly elementos: readonly Elemento[];
  readonly nota?: string | undefined;
  readonly alAlternar: (clave: string) => void;
};

export function GrupoDeCasillas({ titulo, elementos, nota, alAlternar }: PropiedadesDeGrupo) {
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 px-1 text-sm font-medium text-tenue">{titulo}</legend>
      <div className="overflow-hidden rounded-[20px] border border-borde bg-superficie">
        {elementos.map((elemento) => (
          <Casilla
            key={elemento.clave}
            titulo={elemento.titulo}
            detalle={elemento.detalle}
            checked={elemento.marcado}
            disabled={elemento.bloqueado}
            onChange={() => {
              alAlternar(elemento.clave);
            }}
          />
        ))}
      </div>
      {nota !== undefined && <p className="m-0 px-1 text-[13px] text-marcador">{nota}</p>}
    </fieldset>
  );
}
