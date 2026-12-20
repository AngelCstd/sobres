import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';
import { EjemploDePeriodo } from '../ejemplo-de-periodo';
import { FormularioDePeriodo } from '../formulario-de-periodo';
import { type PeriodoDemo, progresoDe } from '../../servicios/onboarding';

type PropiedadesDePaso = {
  readonly sugerido: PeriodoDemo;
  readonly guardado: PeriodoDemo | null;
  readonly hoy: string;
  readonly alGuardar: (periodo: PeriodoDemo) => void;
  readonly alRegresar: () => void;
};

export function PasoPeriodo({ sugerido, guardado, hoy, alGuardar, alRegresar }: PropiedadesDePaso) {
  return (
    <PlantillaDePaso
      guia="Primero, dime para qué fechas vas a planear tu dinero."
      titulo="¿Qué fechas vas a planear?"
      progreso={progresoDe('periodo')}
      alRegresar={alRegresar}
      pie={null}
    >
      <EjemploDePeriodo />
      <FormularioDePeriodo sugerido={sugerido} guardado={guardado} hoy={hoy} alGuardar={alGuardar} />
    </PlantillaDePaso>
  );
}
