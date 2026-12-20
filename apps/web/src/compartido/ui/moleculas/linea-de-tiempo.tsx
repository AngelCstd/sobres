import type { ReactNode } from 'react';

type Hito = { readonly clave: string; readonly contenido: ReactNode };

type PropiedadesDeLinea = {
  readonly hitos: readonly Hito[];
  readonly marcador: 'numero' | 'punto';
};

export function LineaDeTiempo({ hitos, marcador }: PropiedadesDeLinea) {
  const conNumero = marcador === 'numero';
  return (
    <ol className="m-0 flex list-none flex-col p-0 text-[15px]">
      {hitos.map((hito, indice) => (
        <li key={hito.clave} className={`relative flex gap-4 last:pb-0 ${conNumero ? 'items-center pb-5' : 'items-start pb-4'}`}>
          {indice < hitos.length - 1 ? (
            <span
              aria-hidden="true"
              className={`absolute bottom-0 w-0.5 bg-borde ${conNumero ? 'top-7 left-[13px]' : 'top-[18px] left-[5px]'}`}
            />
          ) : null}
          {conNumero ? (
            <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-pastilla border-2 border-borde bg-fondo text-xs font-semibold text-tenue">
              {indice + 1}
            </span>
          ) : (
            <span aria-hidden="true" className="relative mt-[6px] h-3 w-3 shrink-0 rounded-pastilla border-2 border-borde bg-fondo" />
          )}
          <span className={conNumero ? '' : 'leading-relaxed'}>{hito.contenido}</span>
        </li>
      ))}
    </ol>
  );
}
