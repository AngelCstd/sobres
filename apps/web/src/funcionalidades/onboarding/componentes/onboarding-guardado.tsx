'use client';

import { useCallback } from 'react';
import { useSesion } from '@/compartido/sesion/contexto-de-sesion';
import type { PasarDemo } from '../hooks/use-pasar-a-mi-cuenta';
import { useEnCliente, useOnboardingGuardado } from '../hooks/use-onboarding-guardado';
import type { PeriodoDemo } from '../servicios/onboarding';
import { claveDelOnboarding, seRetomaAMitad } from '../servicios/onboarding-guardado';
import { Onboarding } from './onboarding';

type PropiedadesDelOnboardingGuardado = {
  readonly periodoSugerido: PeriodoDemo;
  readonly hoy: string;
  readonly pasar: PasarDemo;
  readonly saltar?: () => Promise<void>;
};

function OnboardingConAlmacen({ pasar, saltar, ...resto }: PropiedadesDelOnboardingGuardado) {
  const { usuarioId } = useSesion();
  const { guardado, guardar, borrar } = useOnboardingGuardado(claveDelOnboarding(usuarioId));
  const pasarYOlvidar = useCallback<PasarDemo>(
    async (demo, hechos) => {
      const resultado = await pasar(demo, hechos);
      if (resultado.tipo === 'listo') {
        borrar();
      }
      return resultado;
    },
    [pasar, borrar],
  );
  return (
    <Onboarding
      {...resto}
      pasar={pasarYOlvidar}
      {...(guardado === null ? {} : { estadoInicial: guardado })}
      retomado={seRetomaAMitad(guardado)}
      alCambiar={guardar}
      {...(saltar === undefined
        ? {}
        : {
            alSaltar: () => {
              borrar();
              void saltar();
            },
          })}
    />
  );
}

export function OnboardingGuardado(propiedades: PropiedadesDelOnboardingGuardado) {
  return useEnCliente() ? <OnboardingConAlmacen {...propiedades} /> : null;
}
