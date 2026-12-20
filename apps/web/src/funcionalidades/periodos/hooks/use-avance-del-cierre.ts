import { useEffect, useReducer } from 'react';
import type { AvanceDelCierre } from '../esquemas/periodos';
import { avanceNuevo, avanzarCierre, claveDelCierre, leerAvance } from '../servicios/cierre';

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

export function leerAvanceGuardado(usuarioId: string, periodoId: string | null): AvanceDelCierre | null {
  return leerAvance(leer(claveDelCierre(usuarioId)), periodoId);
}

export function borrarAvance(usuarioId: string) {
  escribir(claveDelCierre(usuarioId), null);
}

export function useAvanceDelCierre(usuarioId: string, periodoId: string) {
  const [avance, despachar] = useReducer(avanzarCierre, null, () => leerAvanceGuardado(usuarioId, periodoId) ?? avanceNuevo(periodoId));
  useEffect(() => {
    escribir(claveDelCierre(usuarioId), JSON.stringify(avance));
  }, [usuarioId, avance]);
  return { avance, despachar };
}
