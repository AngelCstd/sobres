import type { ReactNode } from 'react';
import { ConAccionesDeCategorias } from '@/funcionalidades/categorias/componentes/con-acciones-de-categorias';

export default function LayoutDeCategorias({ children }: { readonly children: ReactNode }) {
  return <ConAccionesDeCategorias>{children}</ConAccionesDeCategorias>;
}
