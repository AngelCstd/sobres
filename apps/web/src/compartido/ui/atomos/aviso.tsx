import type { ReactNode } from 'react';

export function Aviso({ titulo, children }: { readonly titulo?: string; readonly children: ReactNode }) {
  return (
    <div className="rounded-control bg-aviso px-4 py-3 text-sm leading-snug text-aviso-texto">
      {titulo !== undefined && <strong className="mb-0.5 block font-semibold text-tinta">{titulo}</strong>}
      {children}
    </div>
  );
}
