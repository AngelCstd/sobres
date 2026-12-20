import type { ReactNode } from 'react';
import { ConHojasRapidas } from '@/funcionalidades/hojas-rapidas/componentes/con-hojas-rapidas';
import { ConAccionesDeSobres } from '@/funcionalidades/sobres/componentes/con-acciones-de-sobres';

export default function LayoutDeSobres({ children }: { readonly children: ReactNode }) {
  return (
    <ConAccionesDeSobres>
      <ConHojasRapidas>{children}</ConHojasRapidas>
    </ConAccionesDeSobres>
  );
}
