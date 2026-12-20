import type { HojaDeBaja, TextoDeLaBaja } from '@/compartido/ui/moleculas/zona-de-baja';

export function textoDeLaBaja(hoja: HojaDeBaja, nombre: string): TextoDeLaBaja {
  switch (hoja) {
    case 'eliminar':
      return { titulo: `¿Eliminar ${nombre}?`, texto: 'Se borra para siempre. Solo se puede si nunca tuvo movimientos.', confirmar: 'Sí, eliminar' };
    case 'archivar':
      return { titulo: `¿Archivar ${nombre}?`, texto: 'Deja de aparecer en tus listas. Su historial se queda guardado.', confirmar: 'Sí, archivar' };
    case 'tiene_movimientos':
      return {
        titulo: `${nombre} tiene movimientos`,
        texto: 'No se puede eliminar porque ya tiene movimientos. Puedes archivarla: deja de aparecer en tus listas y su historial se queda.',
        confirmar: 'Archivar en su lugar',
      };
  }
}
