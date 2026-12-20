import type { ReactNode } from 'react';
import { BarraDeCaptura } from './barra-de-captura';

export function MarcoDeCaptura({ titulo, accesorio, children }: { readonly titulo: string; readonly accesorio?: ReactNode; readonly children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-4 pb-8">
      <BarraDeCaptura titulo={titulo} accesorio={accesorio} />
      {children}
    </main>
  );
}
