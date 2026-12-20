import { Enlace } from '@/compartido/ui/atomos/enlace';
import { FONDO_DEL_TONO, type Tono } from '@/compartido/ui/tonos';

export type FilaEnlazada = {
  readonly id: string;
  readonly href: string | null;
  readonly icono: string;
  readonly tono?: Tono | null;
  readonly titulo: string;
  readonly detalle: string;
  readonly monto: string;
  readonly entra: boolean;
  readonly deshecha: boolean;
};

function Contenido({ fila }: { readonly fila: FilaEnlazada }) {
  const fondo = fila.tono === undefined || fila.tono === null ? 'bg-fondo' : FONDO_DEL_TONO[fila.tono];
  return (
    <>
      <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla text-lg ${fondo}`}>
        {fila.icono}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className={`truncate text-[15px] font-semibold ${fila.deshecha ? 'line-through' : ''}`}>{fila.titulo}</b>
        {fila.detalle === '' ? null : <span className="truncate text-[13px] text-tenue">{fila.detalle}</span>}
      </span>
      <span className={`text-[15px] font-semibold whitespace-nowrap ${fila.entra ? 'text-exito' : ''}`}>{fila.monto}</span>
    </>
  );
}

export function FilaDelHistorial({ fila }: { readonly fila: FilaEnlazada }) {
  return (
    <li className={`border-t border-fondo first:border-t-0 ${fila.deshecha ? 'opacity-60' : ''}`}>
      {fila.href === null ? (
        <span className="flex min-h-16 items-center gap-3 px-4 py-3">
          <Contenido fila={fila} />
        </span>
      ) : (
        <Enlace href={fila.href} variante="fila">
          <Contenido fila={fila} />
        </Enlace>
      )}
    </li>
  );
}
