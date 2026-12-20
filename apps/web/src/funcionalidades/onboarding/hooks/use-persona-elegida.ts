import { useState } from 'react';
import type { OpcionDelCatalogo } from '../servicios/catalogo-del-pago';
import { idDeLaPersona } from '../servicios/catalogo-del-pago';

export function usePersonaElegida(personas: readonly OpcionDelCatalogo[], inicial: string, alAgregarPersona: (nombre: string) => void) {
  const [elegida, setElegida] = useState(inicial);
  const [nueva, setNueva] = useState<string | null>(null);
  const [pidiendo, setPidiendo] = useState(false);
  const personaId = elegida !== '' ? elegida : idDeLaPersona(personas, nueva);
  return {
    personaId,
    pidiendo,
    elegir: setElegida,
    pedirNueva: () => {
      setPidiendo(true);
    },
    cancelarNueva: () => {
      setPidiendo(false);
    },
    agregarNueva: (nombre: string) => {
      alAgregarPersona(nombre);
      setElegida('');
      setNueva(nombre);
      setPidiendo(false);
    },
  };
}
