import type { ButtonHTMLAttributes } from 'react';

export type VarianteDeBoton = 'principal' | 'secundario' | 'punteado' | 'fantasma' | 'peligro' | 'peligro-con-borde' | 'en-oscuro' | 'chip' | 'peligro-lleno';
export type TamanoDeBoton = 'grande' | 'mediano' | 'chico' | 'mini';

type PropiedadesDeBoton = ButtonHTMLAttributes<HTMLButtonElement> & {
  readonly variante?: VarianteDeBoton;
  readonly tamano?: TamanoDeBoton;
};

const VARIANTES: Record<VarianteDeBoton, string> = {
  principal: 'bg-tinta text-superficie',
  secundario: 'bg-superficie text-tinta border border-borde',
  punteado: 'border-[1.5px] border-dashed border-casilla text-tinta font-semibold',
  fantasma: 'text-tenue',
  peligro: 'text-peligro-texto',
  'peligro-con-borde': 'border border-borde text-peligro-texto font-semibold',
  'peligro-lleno': 'bg-peligro text-superficie font-semibold',
  'en-oscuro': 'text-superficie font-semibold',
  chip: 'gap-1.5 border border-borde bg-superficie text-tinta',
};

const TAMANOS: Record<TamanoDeBoton, string> = {
  grande: 'h-14 w-full text-base font-semibold',
  mediano: 'h-11 px-2 text-[15px]',
  chico: 'h-10 px-3.5 text-sm font-medium',
  mini: 'h-9 px-3 text-[13px] font-semibold',
};

export function clasesDeBoton(variante: VarianteDeBoton, tamano: TamanoDeBoton): string {
  return `inline-flex items-center justify-center rounded-pastilla transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta disabled:opacity-50 ${TAMANOS[tamano]} ${VARIANTES[variante]}`;
}

export function Boton({ variante = 'principal', tamano = 'grande', className = '', type = 'button', ...resto }: PropiedadesDeBoton) {
  return <button type={type} className={`${clasesDeBoton(variante, tamano)} ${className}`} {...resto} />;
}
