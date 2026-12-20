import type { ReactNode } from 'react';
import { ConEdicionDeSobres } from '@/funcionalidades/sobres/componentes/con-edicion-de-sobres';

export default function LayoutDeEdicionDeSobres({ children }: { readonly children: ReactNode }) {
  return <ConEdicionDeSobres>{children}</ConEdicionDeSobres>;
}
