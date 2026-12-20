import { type RefObject, useEffect } from 'react';

export function useCerrarConEscape(dialogo: RefObject<HTMLElement | null>, alCerrar: () => void) {
  useEffect(() => {
    function alPresionar(evento: KeyboardEvent) {
      const abiertos = document.querySelectorAll('[role="dialog"]');
      if (evento.key === 'Escape' && abiertos[abiertos.length - 1] === dialogo.current) {
        alCerrar();
      }
    }
    document.addEventListener('keydown', alPresionar);
    return () => {
      document.removeEventListener('keydown', alPresionar);
    };
  }, [dialogo, alCerrar]);
}
