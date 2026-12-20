import type { ReactNode } from 'react';
import { IconoAlerta } from './iconos';

export function Alerta({ id, children }: { readonly id?: string; readonly children: ReactNode }) {
  return (
    <p
      id={id}
      role="alert"
      className="m-0 flex items-start gap-2.5 rounded-control bg-peligro-suave px-4 py-3.5 text-sm leading-snug text-peligro-texto"
    >
      <IconoAlerta tamano={18} className="mt-px shrink-0" />
      {children}
    </p>
  );
}
