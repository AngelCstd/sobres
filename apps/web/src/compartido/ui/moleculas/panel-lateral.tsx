import { type ReactNode, useRef } from 'react';
import { BotonRedondo } from '../atomos/boton-redondo';
import { IconoCerrar } from '../atomos/iconos';
import { useCerrarConEscape } from '../hooks/use-cerrar-con-escape';

type PropiedadesDelPanel = {
  readonly etiqueta: string;
  readonly alCerrar: () => void;
  readonly children: ReactNode;
};

export function PanelLateral({ etiqueta, alCerrar, children }: PropiedadesDelPanel) {
  const dialogo = useRef<HTMLElement>(null);
  useCerrarConEscape(dialogo, alCerrar);
  return (
    <div className="fixed inset-0 z-10">
      <div aria-hidden="true" className="absolute inset-0 bg-tinta/45" onClick={alCerrar} />
      <aside
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-label={etiqueta}
        className="absolute inset-y-0 right-0 flex w-[316px] max-w-[85vw] flex-col gap-5 overflow-y-auto rounded-l-[28px] bg-fondo px-5 py-6"
      >
        <div className="flex justify-end">
          <BotonRedondo etiqueta="Cerrar menú" onClick={alCerrar}>
            <IconoCerrar tamano={18} />
          </BotonRedondo>
        </div>
        {children}
      </aside>
    </div>
  );
}
