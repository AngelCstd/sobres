import { centavos } from '@presupuestos/dominio/dinero';
import { Boton } from '@/compartido/ui/atomos/boton';
import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';
import { fechaDentroDelPeriodo } from '../../esquemas/encabezado-de-pago';
import { type BorradorDePago, borradorNuevo, RESTO } from '../../servicios/borrador-de-pago';
import type { CatalogoDelPago } from '../../servicios/catalogo-del-pago';
import { type PeriodoDemo, progresoDe } from '../../servicios/onboarding';
import { CapturaDePago } from '../captura-de-pago';
import { EjemploDePartes } from '../ejemplo-de-partes';

type PropiedadesDePaso = {
  readonly periodo: PeriodoDemo;
  readonly hoy: string;
  readonly catalogo: CatalogoDelPago;
  readonly nombresUsados: readonly string[];
  readonly alAgregarPersona: (nombre: string) => void;
  readonly alGuardar: (borrador: BorradorDePago) => void;
  readonly alSaltar: () => void;
  readonly alRegresar: () => void;
};

export function PasoGasto({ periodo, hoy, catalogo, nombresUsados, alAgregarPersona, alGuardar, alSaltar, alRegresar }: PropiedadesDePaso) {
  const inicial = borradorNuevo(
    { total: centavos(0n), cuentaId: '', fecha: fechaDentroDelPeriodo(periodo, hoy), descripcion: '' },
    { tipo: 'gasto', monto: RESTO, sobreId: '', categoriaId: null, nota: '' },
  );
  return (
    <PlantillaDePaso
      guia="Registremos un gasto de práctica. Toca el monto para escribir cuánto fue, por ejemplo unos tacos de $350."
      titulo="Nuevo gasto"
      explicacion={
        <>
          <span className="block">
            <strong className="font-semibold text-tinta">La cuenta</strong> es de dónde sale el dinero de verdad: tu efectivo, tu tarjeta de débito o tu
            tarjeta de crédito.
          </span>
          <span className="mt-2 block">
            <strong className="font-semibold text-tinta">El sobre</strong> es para qué lo tenías apartado: comida, internet, gatitos. El dinero sigue en tu
            cuenta; el sobre solo dice en qué lo piensas usar.
          </span>
          <span className="mt-2 block">Ejemplo: pagas el súper con tu tarjeta de débito (cuenta) y sale del sobre Comida (sobre).</span>
        </>
      }
      progreso={progresoDe('gasto')}
      alRegresar={alRegresar}
      pie={
        <Boton variante="secundario" onClick={alSaltar}>
          Saltar este paso
        </Boton>
      }
    >
      <EjemploDePartes />
      <CapturaDePago
        inicial={inicial}
        catalogo={catalogo}
        periodo={periodo}
        nombresUsados={nombresUsados}
        alAgregarPersona={alAgregarPersona}
        alGuardar={alGuardar}
      />
    </PlantillaDePaso>
  );
}
