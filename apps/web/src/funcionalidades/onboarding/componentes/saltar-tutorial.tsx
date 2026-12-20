'use client';

import { useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';

export function SaltarTutorial({ alSaltar }: { readonly alSaltar: () => void }) {
  const [abierta, setAbierta] = useState(false);
  const [saltando, setSaltando] = useState(false);
  const cerrar = () => {
    setAbierta(false);
  };
  return (
    <>
      <Boton
        variante="fantasma"
        tamano="chico"
        className="w-auto text-tenue"
        onClick={() => {
          setAbierta(true);
        }}
      >
        Saltar
      </Boton>
      {abierta ? (
        <HojaInferior titulo="¿Saltar el tutorial?" alCerrar={cerrar}>
          <p className="m-0 text-[15px] leading-relaxed text-tenue">Puedes verlo después en Configuración.</p>
          <Boton
            disabled={saltando}
            aria-busy={saltando || undefined}
            onClick={() => {
              setSaltando(true);
              alSaltar();
            }}
          >
            {saltando ? 'Saltando…' : 'Sí, saltar'}
          </Boton>
          <Boton variante="secundario" onClick={cerrar}>
            Seguir con el tutorial
          </Boton>
        </HojaInferior>
      ) : null}
    </>
  );
}
