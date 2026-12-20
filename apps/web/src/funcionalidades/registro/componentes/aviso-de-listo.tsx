'use client';

import { Boton } from '@/compartido/ui/atomos/boton';
import { IconoCheck } from '@/compartido/ui/atomos/iconos';
import { useAvisoDeListo } from '../hooks/aviso-de-listo';
import { useCerrarSolo } from '../hooks/use-cerrar-solo';
import { sePuedeDeshacerElAviso, TEXTO_DE_DESHECHO } from '../servicios/aviso-de-listo';

export function AvisoDeListo() {
  const { aviso, deshacer, cerrar } = useAvisoDeListo();
  useCerrarSolo(aviso !== null && aviso.fase !== 'deshaciendo', cerrar, `${aviso?.transaccionId ?? aviso?.grupoId ?? ''}-${aviso?.fase ?? ''}`);
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-5 bottom-[108px] z-10">
      {aviso === null ? null : (
        <div className="flex flex-col gap-1 rounded-control bg-tinta px-4 py-3.5 text-[15px] text-superficie">
          <div className="flex items-center gap-3">
            <IconoCheck tamano={20} className="shrink-0" />
            <span className="flex-1">{aviso.fase === 'deshecho' ? TEXTO_DE_DESHECHO : aviso.texto}</span>
            {aviso.fase === 'deshecho' || !sePuedeDeshacerElAviso(aviso) ? null : (
              <Boton variante="en-oscuro" tamano="chico" className="underline" onClick={deshacer} disabled={aviso.fase === 'deshaciendo'}>
                {aviso.fase === 'deshaciendo' ? 'Deshaciendo…' : 'Deshacer'}
              </Boton>
            )}
          </div>
          {aviso.error === null ? null : <span className="pl-8 text-[13px] text-peligro-suave">{aviso.error}</span>}
        </div>
      )}
    </div>
  );
}
