import { Boton } from '@/compartido/ui/atomos/boton';
import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';
import { fechaDentroDelPeriodo } from '../../esquemas/encabezado-de-pago';
import type { PrestamoCapturado } from '../../esquemas/prestamo';
import type { CatalogoDelPago } from '../../servicios/catalogo-del-pago';
import { type PeriodoDemo, progresoDe } from '../../servicios/onboarding';
import { FormularioDePrestamo } from '../formulario-de-prestamo';

type PropiedadesDePaso = {
  readonly periodo: PeriodoDemo;
  readonly hoy: string;
  readonly catalogo: CatalogoDelPago;
  readonly nombresUsados: readonly string[];
  readonly loQueTeDebe: (personaId: string) => bigint;
  readonly alAgregarPersona: (nombre: string) => void;
  readonly alRegistrar: (prestamo: PrestamoCapturado) => void;
  readonly alSaltar: () => void;
  readonly alRegresar: () => void;
};

export function PasoPrestamo(propiedades: PropiedadesDePaso) {
  const { periodo, hoy, alSaltar, alRegresar } = propiedades;
  return (
    <PlantillaDePaso
      guia="Por último, un préstamo. Imagina que le prestas a alguien para la cena."
      titulo="Prestar dinero"
      explicacion="El dinero sale de una cuenta y de un sobre, y esa persona queda debiéndote hasta que te pague."
      progreso={progresoDe('prestamo')}
      alRegresar={alRegresar}
      pie={
        <Boton variante="secundario" onClick={alSaltar}>
          Saltar este paso
        </Boton>
      }
    >
      <FormularioDePrestamo
        catalogo={propiedades.catalogo}
        fechaSugerida={fechaDentroDelPeriodo(periodo, hoy)}
        periodo={periodo}
        nombresUsados={propiedades.nombresUsados}
        loQueTeDebe={propiedades.loQueTeDebe}
        alAgregarPersona={propiedades.alAgregarPersona}
        alRegistrar={propiedades.alRegistrar}
      />
    </PlantillaDePaso>
  );
}
