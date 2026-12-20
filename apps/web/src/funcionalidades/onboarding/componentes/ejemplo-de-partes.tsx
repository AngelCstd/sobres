import type { ReactNode } from 'react';
import { LineaDeTiempo } from '@/compartido/ui/moleculas/linea-de-tiempo';

function Clave({ children }: { readonly children: ReactNode }) {
  return <strong className="font-semibold">{children}</strong>;
}

const HITOS_DEL_EJEMPLO = [
  {
    clave: 'total',
    contenido: (
      <>
        Pagaste $1,200 del súper con tu <Clave>cuenta débito</Clave>.
      </>
    ),
  },
  {
    clave: 'tuya',
    contenido: (
      <>
        $750 eran tuyos: salen del <Clave>sobre Súper</Clave> como <Clave>gasto Despensa</Clave>.
      </>
    ),
  },
  {
    clave: 'sofi',
    contenido: (
      <>
        $450 eran de Sofi: <Clave>Sofi te los debe</Clave>.
      </>
    ),
  },
];

export function EjemploDePartes() {
  return (
    <section aria-label="Ejemplo de un gasto con partes" className="flex flex-col gap-3 rounded-tarjeta border border-borde bg-superficie p-5">
      <LineaDeTiempo hitos={HITOS_DEL_EJEMPLO} marcador="punto" />
      <p className="m-0 text-[15px] leading-relaxed text-tenue">
        Ese gasto tiene <strong className="font-semibold text-tinta">dos partes</strong>: la tuya y la de Sofi.
      </p>
    </section>
  );
}
