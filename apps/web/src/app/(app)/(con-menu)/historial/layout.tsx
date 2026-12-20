import type { ReactNode } from 'react';
import { ConAccionesDelHistorial } from '@/funcionalidades/historial/componentes/con-acciones-del-historial';

export default function LayoutDelHistorial({ children }: { readonly children: ReactNode }) {
  return <ConAccionesDelHistorial>{children}</ConAccionesDelHistorial>;
}
