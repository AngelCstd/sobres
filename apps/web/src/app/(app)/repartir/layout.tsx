import type { ReactNode } from 'react';
import { ConAccionesDeSobres } from '@/funcionalidades/sobres/componentes/con-acciones-de-sobres';

export default function LayoutDeRepartir({ children }: { readonly children: ReactNode }) {
  return <ConAccionesDeSobres>{children}</ConAccionesDeSobres>;
}
