import { Boton } from '@/compartido/ui/atomos/boton';
import type { Captura } from './pantalla-del-registro';

export function BotonDeGuardar({ captura, texto }: { readonly captura: Captura; readonly texto: string }) {
  return (
    <Boton type="submit" disabled={captura.guardando} aria-busy={captura.guardando || undefined} className="mt-auto">
      {captura.guardando ? 'Guardando…' : captura.fallo ? 'Intentar otra vez' : texto}
    </Boton>
  );
}
