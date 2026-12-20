import { FONDO_DEL_TONO, type Tono } from '../tonos';

type PropiedadesDePastilla = {
  readonly nombre: string;
  readonly icono: string;
  readonly tono: Tono;
  readonly activa?: boolean;
};

export function PastillaDeCategoria({ nombre, icono, tono, activa = false }: PropiedadesDePastilla) {
  const borde = activa ? 'border-2 border-tinta pl-[5px] pr-[13px]' : 'border border-borde pl-1.5 pr-3.5';
  return (
    <span className={`inline-flex h-10 items-center gap-2 rounded-pastilla bg-superficie text-sm font-medium whitespace-nowrap ${borde}`}>
      <span aria-hidden="true" className={`flex h-7 w-7 items-center justify-center rounded-pastilla ${FONDO_DEL_TONO[tono]}`}>
        {icono}
      </span>
      {nombre}
    </span>
  );
}
