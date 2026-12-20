import type { ReactNode } from 'react';

export function Logo({ icono, tamano = 'normal' }: { readonly icono: ReactNode; readonly tamano?: 'normal' | 'grande' }) {
  const medidas = tamano === 'grande' ? 'h-16 w-16 rounded-[20px]' : 'h-13 w-13 rounded-control';
  return <div className={`flex items-center justify-center bg-tinta text-fondo ${medidas}`}>{icono}</div>;
}
