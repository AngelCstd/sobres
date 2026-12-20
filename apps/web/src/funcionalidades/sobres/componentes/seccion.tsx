import type { ReactNode } from 'react';

export function Seccion({ titulo, accion, children }: { readonly titulo: string; readonly accion?: ReactNode; readonly children: ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="m-0 text-[17px] font-bold">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

export function ListaBlanca({ children }: { readonly children: ReactNode }) {
  return <ul className="m-0 flex list-none flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie p-0">{children}</ul>;
}
