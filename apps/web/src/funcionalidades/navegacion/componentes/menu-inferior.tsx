'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { BotonRedondo } from '@/compartido/ui/atomos/boton-redondo';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { OpcionesDeRegistro } from '@/funcionalidades/registro/componentes/opciones-de-registro';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoCasa, IconoCuentas, IconoMas, IconoReloj, IconoSobre } from '@/compartido/ui/atomos/iconos';
import { type Pestana, PESTANAS, pestanaActiva } from '../servicios/rutas';

const ICONOS: Readonly<Record<Pestana, ReactNode>> = {
  inicio: <IconoCasa tamano={22} />,
  sobres: <IconoSobre tamano={22} />,
  historial: <IconoReloj tamano={22} />,
  cuentas: <IconoCuentas tamano={22} />,
};

function PestanaDelMenu({ pestana, nombre, ruta, activa }: { readonly pestana: Pestana; readonly nombre: string; readonly ruta: string; readonly activa: boolean }) {
  return (
    <Enlace
      href={ruta}
      variante="simple"
      actual={activa}
      className={`flex min-h-12 flex-col items-center gap-1 pt-1 text-[11px] ${activa ? 'font-bold text-tinta' : 'font-medium text-tenue'}`}
    >
      {ICONOS[pestana]}
      {nombre}
    </Enlace>
  );
}

export function MenuInferior() {
  const ruta = usePathname();
  const activa = pestanaActiva(ruta);
  const [abiertaEn, setAbiertaEn] = useState<string | null>(null);
  const abierta = abiertaEn === ruta;
  const izquierda = PESTANAS.slice(0, 2);
  const derecha = PESTANAS.slice(2);
  return (
    <nav aria-label="Menú" className="fixed inset-x-0 bottom-0 z-[5] grid h-[88px] grid-cols-5 items-start border-t border-borde bg-superficie px-2 pt-2">
      {izquierda.map((p) => (
        <PestanaDelMenu key={p.pestana} {...p} activa={activa === p.pestana} />
      ))}
      <BotonRedondo
        etiqueta="Registrar"
        variante="capturar"
        aria-haspopup="dialog"
        aria-expanded={abierta}
        className="-mt-[22px] justify-self-center"
        onClick={() => {
          setAbiertaEn(ruta);
        }}
      >
        <IconoMas tamano={24} strokeWidth={2.4} />
      </BotonRedondo>
      {derecha.map((p) => (
        <PestanaDelMenu key={p.pestana} {...p} activa={activa === p.pestana} />
      ))}
      {abierta && (
        <HojaInferior
          titulo="¿Qué quieres registrar?"
          alCerrar={() => {
            setAbiertaEn(null);
          }}
        >
          <OpcionesDeRegistro />
        </HojaInferior>
      )}
    </nav>
  );
}
