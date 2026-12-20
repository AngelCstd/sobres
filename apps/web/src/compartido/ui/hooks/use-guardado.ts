import { useState } from 'react';

type Resultado = { readonly tipo: string; readonly mensaje?: string };

export function useGuardado() {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar<R extends Resultado>(hacer: () => Promise<R>): Promise<R | null> {
    if (ocupado) {
      return null;
    }
    setOcupado(true);
    setError(null);
    const resultado = await hacer();
    setOcupado(false);
    if (resultado.tipo === 'error') {
      setError(resultado.mensaje ?? null);
    }
    return resultado;
  }

  function limpiar() {
    setError(null);
  }

  return { ocupado, error, guardar, limpiar };
}
