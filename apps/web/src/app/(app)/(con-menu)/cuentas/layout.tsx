import type { ReactNode } from 'react';
import { ConHojasRapidas } from '@/funcionalidades/hojas-rapidas/componentes/con-hojas-rapidas';
import { ConAccionesDeCuentas } from '@/funcionalidades/cuentas/componentes/con-acciones-de-cuentas';

export default function LayoutDeCuentas({ children }: { readonly children: ReactNode }) {
  return (
    <ConAccionesDeCuentas>
      <ConHojasRapidas>{children}</ConHojasRapidas>
    </ConAccionesDeCuentas>
  );
}
