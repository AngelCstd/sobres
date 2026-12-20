'use client';

import { useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { nombre as esquemaDeNombre } from '@/compartido/formularios/campos';
import { nombreUsado } from '../servicios/nombres';

type PropiedadesDeHoja = {
  readonly nombresUsados: readonly string[];
  readonly alAgregar: (nombre: string) => void;
  readonly alCerrar: () => void;
  readonly titulo?: string;
  readonly ejemplo?: string;
};

export function HojaDeNuevaPersona({ nombresUsados, alAgregar, alCerrar, titulo = 'Nueva persona', ejemplo = 'Ian' }: PropiedadesDeHoja) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  function agregar() {
    const lectura = esquemaDeNombre.safeParse(nombre);
    if (!lectura.success) {
      setError(lectura.error.issues[0]?.message);
      return;
    }
    if (nombreUsado(nombresUsados, lectura.data)) {
      setError('Ya tienes una cuenta con ese nombre.');
      return;
    }
    alAgregar(lectura.data);
  }

  return (
    <HojaInferior titulo={titulo} alCerrar={alCerrar}>
      <CampoDeTexto
        etiqueta="Nombre"
        placeholder={ejemplo}
        autoComplete="off"
        value={nombre}
        onChange={(evento) => {
          setNombre(evento.target.value);
        }}
        onKeyDown={(evento) => {
          if (evento.key === 'Enter') {
            evento.preventDefault();
            agregar();
          }
        }}
        mensajeDeError={error}
      />
      <Boton onClick={agregar}>Agregar</Boton>
    </HojaInferior>
  );
}
