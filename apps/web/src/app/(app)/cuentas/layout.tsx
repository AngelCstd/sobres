import type { ReactNode } from 'react';
import { ConAccionesDeCuentas } from '@/funcionalidades/cuentas/componentes/con-acciones-de-cuentas';

export default function LayoutDeCuentas({ children }: { readonly children: ReactNode }) {
  return <ConAccionesDeCuentas>{children}</ConAccionesDeCuentas>;
}
