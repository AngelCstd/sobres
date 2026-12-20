import type { ReactNode } from 'react';
import { ConAccionesDeSobres } from '@/funcionalidades/sobres/componentes/con-acciones-de-sobres';

export default function LayoutDeSobres({ children }: { readonly children: ReactNode }) {
  return <ConAccionesDeSobres>{children}</ConAccionesDeSobres>;
}
