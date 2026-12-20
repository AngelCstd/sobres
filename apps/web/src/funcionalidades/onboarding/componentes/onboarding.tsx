'use client';

import { useState } from 'react';
import { Aviso } from '@/compartido/ui/atomos/aviso';
import { ProveedorDelAccesorioDelPaso } from '@/compartido/ui/plantillas/accesorio-del-paso';
import type { PasarDemo } from '../hooks/use-pasar-a-mi-cuenta';
import { useOnboarding } from '../hooks/use-onboarding';
import { catalogoDelPago } from '../servicios/catalogo-del-pago';
import type { EstadoDeOnboarding, PeriodoDemo } from '../servicios/onboarding';
import { loQueTeDebe, porRepartir } from '../servicios/saldos-del-demo';
import { PasoBienvenida } from './pasos/paso-bienvenida';
import { PasoCategoria } from './pasos/paso-categoria';
import { PasoCuenta } from './pasos/paso-cuenta';
import { PasoGasto } from './pasos/paso-gasto';
import { PasoPeriodo } from './pasos/paso-periodo';
import { PasoPrestamo } from './pasos/paso-prestamo';
import { PasoResumen } from './pasos/paso-resumen';
import { PasoSobre } from './pasos/paso-sobre';
import { SaltarTutorial } from './saltar-tutorial';

type PropiedadesDeOnboarding = {
  readonly periodoSugerido: PeriodoDemo;
  readonly hoy: string;
  readonly pasar: PasarDemo;
  readonly estadoInicial?: EstadoDeOnboarding;
  readonly retomado?: boolean;
  readonly alCambiar?: (estado: EstadoDeOnboarding) => void;
  readonly alSaltar?: () => void;
};

type PropiedadesDePasos = {
  readonly onboarding: ReturnType<typeof useOnboarding>;
  readonly periodoSugerido: PeriodoDemo;
  readonly hoy: string;
  readonly pasar: PasarDemo;
  readonly alEmpezarDeCero: () => void;
};

function PasoActual({ onboarding, periodoSugerido, hoy, pasar, alEmpezarDeCero }: PropiedadesDePasos) {
  const { estado, puedeContinuar, continuar, regresar } = onboarding;
  const nombresDeCuentas = estado.cuentas.map((cuenta) => cuenta.nombre);
  const periodo = estado.periodo ?? periodoSugerido;

  switch (estado.paso) {
    case 'bienvenida':
      return <PasoBienvenida alEmpezar={onboarding.empezar} />;
    case 'periodo':
      return <PasoPeriodo sugerido={periodoSugerido} guardado={estado.periodo} hoy={hoy} alGuardar={onboarding.guardarPeriodo} alRegresar={regresar} />;
    case 'cuenta':
      return (
        <PasoCuenta
          cuentas={estado.cuentas}
          puedeContinuar={puedeContinuar}
          alAgregar={onboarding.agregarCuenta}
          alContinuar={continuar}
          alRegresar={regresar}
        />
      );
    case 'sobre':
      return (
        <PasoSobre
          sobres={estado.sobres}
          porRepartir={porRepartir(estado)}
          puedeContinuar={puedeContinuar}
          alAgregar={onboarding.agregarSobre}
          alContinuar={continuar}
          alRegresar={regresar}
        />
      );
    case 'categoria':
      return <PasoCategoria categorias={estado.categorias} alAgregar={onboarding.agregarCategoria} alContinuar={continuar} alRegresar={regresar} />;
    case 'gasto':
      return (
        <PasoGasto
          periodo={periodo}
          hoy={hoy}
          catalogo={catalogoDelPago(estado)}
          nombresUsados={nombresDeCuentas}
          alAgregarPersona={onboarding.agregarPersona}
          alGuardar={onboarding.registrarGasto}
          alSaltar={continuar}
          alRegresar={regresar}
        />
      );
    case 'prestamo':
      return (
        <PasoPrestamo
          periodo={periodo}
          hoy={hoy}
          catalogo={catalogoDelPago(estado)}
          nombresUsados={nombresDeCuentas}
          loQueTeDebe={(personaId) => loQueTeDebe(estado, personaId)}
          alAgregarPersona={onboarding.agregarPersona}
          alRegistrar={onboarding.registrarPrestamo}
          alSaltar={continuar}
          alRegresar={regresar}
        />
      );
    case 'resumen':
      return <PasoResumen estado={estado} pasar={pasar} alRegresar={regresar} alEmpezarDeCero={alEmpezarDeCero} />;
  }
}

function Pasos({ periodoSugerido, hoy, pasar, estadoInicial, retomado = false, alCambiar }: PropiedadesDeOnboarding) {
  const onboarding = useOnboarding(estadoInicial, undefined, alCambiar);
  const [pasoRetomado] = useState(estadoInicial?.paso);
  const paso = <PasoActual onboarding={onboarding} periodoSugerido={periodoSugerido} hoy={hoy} pasar={pasar} alEmpezarDeCero={onboarding.reiniciar} />;
  if (!retomado || onboarding.estado.paso !== pasoRetomado) {
    return paso;
  }
  return (
    <>
      <div className="px-6 pt-4">
        <Aviso>Seguimos donde te quedaste.</Aviso>
      </div>
      {paso}
    </>
  );
}

export function Onboarding({ alSaltar, ...resto }: PropiedadesDeOnboarding) {
  return (
    <ProveedorDelAccesorioDelPaso accesorio={alSaltar === undefined ? null : <SaltarTutorial alSaltar={alSaltar} />}>
      <Pasos {...resto} />
    </ProveedorDelAccesorioDelPaso>
  );
}
