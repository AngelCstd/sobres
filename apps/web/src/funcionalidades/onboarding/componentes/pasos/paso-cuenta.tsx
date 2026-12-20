import { Boton } from '@/compartido/ui/atomos/boton';
import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';
import type { CuentaCapturada } from '../../esquemas/cuenta';
import { type CuentaDemo, progresoDe } from '../../servicios/onboarding';
import { FormularioDeCuenta } from '../formulario-de-cuenta';
import { ListaDeCuentas } from '../lista-de-cuentas';

type PropiedadesDePaso = {
  readonly cuentas: readonly CuentaDemo[];
  readonly puedeContinuar: boolean;
  readonly alAgregar: (cuenta: CuentaCapturada) => void;
  readonly alContinuar: () => void;
  readonly alRegresar: () => void;
};

export function PasoCuenta({ cuentas, puedeContinuar, alAgregar, alContinuar, alRegresar }: PropiedadesDePaso) {
  const guia =
    cuentas.length === 0
      ? 'Ahora dime dónde está tu dinero. Empieza por la cuenta donde te pagan.'
      : '¡Bien! Agrega otra si quieres: tu tarjeta, alguien que te debe o de dónde te llega dinero.';
  return (
    <PlantillaDePaso
      guia={guia}
      titulo="Nueva cuenta"
      explicacion="Una cuenta es dónde está tu dinero o tu deuda. Los sobres dicen para qué es."
      progreso={progresoDe('cuenta')}
      alRegresar={alRegresar}
      pie={
        <>
          {!puedeContinuar && cuentas.length > 0 && (
            <p className="m-0 text-center text-[13px] text-tenue">Para seguir necesitas al menos una cuenta de efectivo o débito.</p>
          )}
          <Boton onClick={alContinuar} disabled={!puedeContinuar}>
            Seguir con los sobres
          </Boton>
        </>
      }
    >
      <ListaDeCuentas cuentas={cuentas} />
      <FormularioDeCuenta nombresUsados={cuentas.map((cuenta) => cuenta.nombre)} alAgregar={alAgregar} />
    </PlantillaDePaso>
  );
}
