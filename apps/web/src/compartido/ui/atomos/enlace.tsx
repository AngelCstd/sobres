import Link from 'next/link';
import type { ReactNode } from 'react';
import { clasesDeBoton } from './boton';

export type VarianteDeEnlace = 'texto' | 'principal' | 'secundario' | 'simple' | 'claro' | 'accion' | 'pastilla' | 'fila';

type PropiedadesDeEnlace = {
  readonly href: string;
  readonly children: ReactNode;
  readonly variante?: VarianteDeEnlace;
  readonly externo?: boolean;
  readonly className?: string;
  readonly 'aria-label'?: string;
  readonly actual?: boolean;
};

const VARIANTES: Record<VarianteDeEnlace, string> = {
  texto: 'font-semibold text-tinta underline underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta',
  principal: clasesDeBoton('principal', 'grande'),
  secundario: clasesDeBoton('secundario', 'grande'),
  simple: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta',
  claro:
    'inline-flex h-11 shrink-0 items-center rounded-pastilla bg-superficie px-[18px] text-[15px] font-semibold whitespace-nowrap text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-superficie',
  accion:
    'inline-flex h-9 shrink-0 items-center rounded-pastilla bg-superficie px-3.5 text-[13px] font-semibold whitespace-nowrap text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-superficie',
  pastilla:
    'inline-flex h-9 shrink-0 items-center rounded-pastilla border border-borde bg-superficie px-3.5 text-sm font-medium whitespace-nowrap text-tinta aria-[current=page]:border-tinta aria-[current=page]:bg-tinta aria-[current=page]:text-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta',
  fila: 'flex min-h-16 items-center gap-3 px-4 py-3 text-tinta focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tinta',
};

export function Enlace({ href, children, variante = 'texto', externo = false, className = '', 'aria-label': etiqueta, actual = false }: PropiedadesDeEnlace) {
  const clases = `${VARIANTES[variante]} ${className}`;
  if (externo) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={clases} aria-label={etiqueta}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} prefetch={false} className={clases} aria-label={etiqueta} aria-current={actual ? 'page' : undefined}>
      {children}
    </Link>
  );
}
