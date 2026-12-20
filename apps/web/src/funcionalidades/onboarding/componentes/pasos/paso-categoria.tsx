import { Boton } from '@/compartido/ui/atomos/boton';
import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';
import type { CategoriaCapturada } from '../../esquemas/categoria';
import { type CategoriaDemo, progresoDe } from '../../servicios/onboarding';
import { FormularioDeCategoria } from '../formulario-de-categoria';
import { ListaDeCategorias } from '../lista-de-categorias';

type PropiedadesDePaso = {
  readonly categorias: readonly CategoriaDemo[];
  readonly alAgregar: (categoria: CategoriaCapturada) => void;
  readonly alContinuar: () => void;
  readonly alRegresar: () => void;
};

export function PasoCategoria({ categorias, alAgregar, alContinuar, alRegresar }: PropiedadesDePaso) {
  const guia =
    categorias.length === 0
      ? 'Las categorías son opcionales, pero te dicen en qué se va tu dinero. Crea una, como Comida.'
      : '¡Muy bien! Agrega otra o sigue con tu primer gasto.';
  return (
    <PlantillaDePaso
      guia={guia}
      titulo="Nueva categoría"
      explicacion="Una categoría dice en qué se fue tu dinero, sin importar de qué sobre salió. Ej.: de tu sobre Salidas puedes gastar en Comida, Cine o Ropa."
      progreso={progresoDe('categoria')}
      alRegresar={alRegresar}
      pie={
        <Boton onClick={alContinuar} variante={categorias.length === 0 ? 'secundario' : 'principal'}>
          {categorias.length === 0 ? 'Saltar por ahora' : 'Seguir con un gasto'}
        </Boton>
      }
    >
      <ListaDeCategorias categorias={categorias} />
      <FormularioDeCategoria nombresUsados={categorias.map((categoria) => categoria.nombre)} alAgregar={alAgregar} />
    </PlantillaDePaso>
  );
}
