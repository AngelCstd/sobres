'use client';

import { useState } from 'react';
import { useSesion } from '@/compartido/sesion/contexto-de-sesion';
import { BotonRedondo } from '@/compartido/ui/atomos/boton-redondo';
import { inicialDe } from '../servicios/rutas';
import { PanelDePerfil } from './panel-de-perfil';

export function BotonDePerfil() {
  const { correo, nombre } = useSesion();
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <BotonRedondo
        variante="avatar"
        etiqueta="Abrir tu perfil y el menú"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => {
          setAbierto(true);
        }}
      >
        {inicialDe(nombre ?? correo)}
      </BotonRedondo>
      {abierto ? (
        <PanelDePerfil
          alCerrar={() => {
            setAbierto(false);
          }}
        />
      ) : null}
    </>
  );
}
