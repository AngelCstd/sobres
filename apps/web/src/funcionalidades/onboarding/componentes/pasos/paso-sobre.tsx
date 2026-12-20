import { type Centavos, formatearMonto } from '@presupuestos/dominio/dinero';
import { Aviso } from '@/compartido/ui/atomos/aviso';
import { Boton } from '@/compartido/ui/atomos/boton';
import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';
import type { SobreCapturado } from '../../esquemas/sobre';
import { progresoDe, type SobreDemo } from '../../servicios/onboarding';
import { FormularioDeSobre } from '../formulario-de-sobre';
import { ListaDeSobres } from '../lista-de-sobres';

type PropiedadesDePaso = {
  readonly sobres: readonly SobreDemo[];
  readonly porRepartir: Centavos;
  readonly puedeContinuar: boolean;
  readonly alAgregar: (sobre: SobreCapturado) => void;
  readonly alContinuar: () => void;
  readonly alRegresar: () => void;
};

export function PasoSobre({ sobres, porRepartir, puedeContinuar, alAgregar, alContinuar, alRegresar }: PropiedadesDePaso) {
  const guia =
    sobres.length === 0
      ? 'Ahora aparta tu dinero en sobres. Crea uno para algo que pagas seguido, como el súper.'
      : '¡Listo! Si quieres, crea otro: uno para ahorrar es buena idea.';
  return (
    <PlantillaDePaso
      guia={guia}
      titulo="Nuevo sobre"
      explicacion="Un sobre es dinero apartado para algo: la comida, la renta, la comida de tus gatos. Le pones dinero desde Por repartir y de ahí salen tus gastos."
      progreso={progresoDe('sobre')}
      alRegresar={alRegresar}
      pie={
        <Boton onClick={alContinuar} disabled={!puedeContinuar}>
          Seguir con las categorías
        </Boton>
      }
    >
      <Aviso titulo={`Por repartir: ${formatearMonto(porRepartir)}`}>Es el dinero de tus cuentas que aún no tiene sobre.</Aviso>
      <ListaDeSobres sobres={sobres} />
      <FormularioDeSobre porRepartir={porRepartir} nombresUsados={sobres.map((sobre) => sobre.nombre)} alAgregar={alAgregar} />
    </PlantillaDePaso>
  );
}
