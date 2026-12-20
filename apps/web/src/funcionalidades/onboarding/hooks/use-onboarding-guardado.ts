import { useCallback, useState, useSyncExternalStore } from 'react';
import type { EstadoDeOnboarding } from '../servicios/onboarding';
import { estaVacio, guardarComoTexto, leerGuardado } from '../servicios/onboarding-guardado';

const sinSuscripcion = () => () => undefined;

export function useEnCliente(): boolean {
  return useSyncExternalStore(
    sinSuscripcion,
    () => true,
    () => false,
  );
}

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function escribir(clave: string, texto: string | null) {
  try {
    if (texto === null) {
      localStorage.removeItem(clave);
    } else {
      localStorage.setItem(clave, texto);
    }
  } catch {
    return;
  }
}

export function useOnboardingGuardado(clave: string) {
  const [guardado] = useState(() => leerGuardado(leer(clave)));
  const guardar = useCallback(
    (estado: EstadoDeOnboarding) => {
      escribir(clave, estaVacio(estado) ? null : guardarComoTexto(estado));
    },
    [clave],
  );
  const borrar = useCallback(() => {
    escribir(clave, null);
  }, [clave]);
  return { guardado, guardar, borrar };
}
