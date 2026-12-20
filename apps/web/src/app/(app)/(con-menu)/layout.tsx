import type { ReactNode } from 'react';
import { MenuInferior } from '@/funcionalidades/navegacion/componentes/menu-inferior';
import { AvisoDeListo } from '@/funcionalidades/registro/componentes/aviso-de-listo';
import { ConAccionesReales } from '@/funcionalidades/registro/componentes/con-acciones-reales';

export default function DisenoConMenu({ children }: { readonly children: ReactNode }) {
  return (
    <ConAccionesReales>
      {children}
      <AvisoDeListo />
      <MenuInferior />
    </ConAccionesReales>
  );
}
