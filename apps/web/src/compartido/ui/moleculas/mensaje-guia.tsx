import type { ReactNode } from 'react';

export function MensajeGuia({ children }: { readonly children: ReactNode }) {
  return (
    <p className="m-0 w-fit max-w-[90%] rounded-[20px] rounded-tl-md bg-tinta px-4 py-3 text-[15px] leading-snug text-fondo">{children}</p>
  );
}
