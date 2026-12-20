import { useState } from 'react';
import type { ResultadoDeSobres } from '../servicios/resultado-de-sobres';
import { useAccionesDeSobres } from './acciones-de-sobres';

export function useEnvioDeSobres() {
  const acciones = useAccionesDeSobres();
  const [clave] = useState(() => acciones.nuevaClave());
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(hacer: (clave: string) => Promise<ResultadoDeSobres>): Promise<false | { readonly grupoId: string | null }> {
    if (enviando) {
      return false;
    }
    setEnviando(true);
    setError(null);
    const resultado = await hacer(clave);
    setEnviando(false);
    if (resultado.tipo === 'error') {
      setError(resultado.mensaje);
      return false;
    }
    return { grupoId: resultado.grupoId ?? null };
  }

  return { acciones, enviando, error, enviar };
}
