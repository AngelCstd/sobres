import { BarraDeAvance } from '@/compartido/ui/atomos/barra-de-avance';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { FONDO_DEL_TONO } from '@/compartido/ui/tonos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import type { FilaDeSobre as Fila } from '../servicios/pantalla-de-sobres';

export function FilaDeSobre({ fila }: { readonly fila: Fila }) {
  return (
    <li className="border-t border-fondo first:border-t-0">
      <Enlace href={RUTAS.sobre(fila.id)} variante="simple" className="flex flex-col gap-2.5 px-4 py-3.5">
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla text-lg ${fila.tono === null ? 'bg-fondo' : FONDO_DEL_TONO[fila.tono]}`}>
            {fila.icono}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <b className="truncate text-[15px] font-semibold">{fila.nombre}</b>
            {fila.descripcion === undefined || fila.descripcion === null ? null : <span className="truncate text-[13px] text-marcador">{fila.descripcion}</span>}
            <span className="text-[13px] leading-snug text-tenue">{fila.detalle}</span>
          </span>
          <span className="flex shrink-0 flex-col items-end">
            <span className={`text-[15px] font-semibold ${fila.bajo ? 'text-peligro-texto' : fila.etiquetaDelMonto === null ? 'text-tenue' : ''}`}>{fila.monto}</span>
            {fila.etiquetaDelMonto === null ? null : <span className="text-xs text-tenue">{fila.etiquetaDelMonto}</span>}
          </span>
        </span>
        <BarraDeAvance metiste={fila.barra.metiste} gastaste={fila.barra.gastaste} />
        {fila.faltaMeter === null ? null : <span className="text-[13px] text-tenue">{fila.faltaMeter}</span>}
      </Enlace>
    </li>
  );
}
