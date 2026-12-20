import { PastillaDeCategoria } from '@/compartido/ui/atomos/pastilla-de-categoria';
import type { CategoriaDemo } from '../servicios/onboarding';

export function ListaDeCategorias({ categorias }: { readonly categorias: readonly CategoriaDemo[] }) {
  if (categorias.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Categorías que creaste" className="m-0 flex list-none flex-wrap gap-2 p-0">
      {categorias.map((categoria) => (
        <li key={categoria.id}>
          <PastillaDeCategoria nombre={categoria.nombre} icono={categoria.icono} tono={categoria.tono} />
        </li>
      ))}
    </ul>
  );
}
