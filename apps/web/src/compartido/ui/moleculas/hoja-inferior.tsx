import { type ReactNode, useId, useRef } from 'react';
import { Boton } from '../atomos/boton';
import { useCerrarConEscape } from '../hooks/use-cerrar-con-escape';

type PropiedadesDeHoja = {
  readonly titulo: string;
  readonly alCerrar: () => void;
  readonly children: ReactNode;
};

export function HojaInferior({ titulo, alCerrar, children }: PropiedadesDeHoja) {
  const idDelTitulo = useId();
  const dialogo = useRef<HTMLElement>(null);

  useCerrarConEscape(dialogo, alCerrar);

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-end">
      <div aria-hidden="true" className="absolute inset-0 bg-tinta/45" onClick={alCerrar} />
      <section
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idDelTitulo}
        className="relative flex max-h-[92dvh] flex-col gap-3.5 overflow-y-auto rounded-t-[28px] bg-fondo px-6 pt-2.5 pb-8"
      >
        <span aria-hidden="true" className="mx-auto mb-1 h-[5px] w-10 rounded-pastilla bg-casilla" />
        <header className="flex items-center justify-between">
          <h2 id={idDelTitulo} className="m-0 text-xl font-bold">
            {titulo}
          </h2>
          <Boton variante="fantasma" tamano="mediano" onClick={alCerrar}>
            Cancelar
          </Boton>
        </header>
        {children}
      </section>
    </div>
  );
}
