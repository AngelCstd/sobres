import { FormularioDeCategoria } from '@/funcionalidades/categorias/componentes/formulario-de-categoria';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';

export default function PaginaDeNuevaCategoria() {
  return (
    <MarcoDeCaptura titulo="Nueva categoría">
      <FormularioDeCategoria />
    </MarcoDeCaptura>
  );
}
