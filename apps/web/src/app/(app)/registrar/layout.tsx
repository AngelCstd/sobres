import type { ReactNode } from 'react';
import { ConAccionesReales } from '@/funcionalidades/registro/componentes/con-acciones-reales';

export default function LayoutDelRegistro({ children }: { readonly children: ReactNode }) {
  return <ConAccionesReales>{children}</ConAccionesReales>;
}
