export const COLORES_DE_CATEGORIA = ['durazno', 'cielo', 'rosa', 'salvia', 'vainilla', 'lavanda', 'terracota'] as const;

export type ColorDeCategoria = (typeof COLORES_DE_CATEGORIA)[number];

export const LARGO_MAXIMO_DEL_ICONO = 16;

const PICTOGRAMA = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const PUNTO_DE_CODIGO = /./gsu;

function puntosDeCodigo(texto: string): number {
  return texto.match(PUNTO_DE_CODIGO)?.length ?? 0;
}

export function esColorDeCategoria(texto: string): texto is ColorDeCategoria {
  return COLORES_DE_CATEGORIA.some((color) => color === texto);
}

export function esIconoDeCategoria(texto: string): boolean {
  const grafemas = [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(texto)];
  return grafemas.length === 1 && PICTOGRAMA.test(texto) && puntosDeCodigo(texto) <= LARGO_MAXIMO_DEL_ICONO;
}
