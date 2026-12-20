'use client';

import { type ComponentProps, useState } from 'react';
import { CampoDeTexto } from './campo-de-texto';
import { BotonRedondo } from '../atomos/boton-redondo';
import { IconoOjo, IconoOjoTachado } from '../atomos/iconos';

type PropiedadesDeContrasena = Omit<ComponentProps<typeof CampoDeTexto>, 'type' | 'accesorio'>;

export function CampoDeContrasena(propiedades: PropiedadesDeContrasena) {
  const [visible, setVisible] = useState(false);
  return (
    <CampoDeTexto
      {...propiedades}
      type={visible ? 'text' : 'password'}
      accesorio={
        <BotonRedondo
          etiqueta={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          variante="discreto"
          aria-pressed={visible}
          onClick={() => {
            setVisible(!visible);
          }}
        >
          {visible ? <IconoOjoTachado /> : <IconoOjo />}
        </BotonRedondo>
      }
    />
  );
}
