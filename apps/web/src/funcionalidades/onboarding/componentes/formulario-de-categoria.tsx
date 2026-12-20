'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { type SubmitEvent, useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { PastillaDeCategoria } from '@/compartido/ui/atomos/pastilla-de-categoria';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { SelectorDeIcono } from '@/compartido/ui/moleculas/selector-de-icono';
import { SelectorDeTono } from '@/compartido/ui/moleculas/selector-de-tono';
import type { Tono } from '@/compartido/ui/tonos';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { type CategoriaCapturada, esquemaDeCategoria } from '../esquemas/categoria';
import { nombreUsado } from '../servicios/nombres';
import { GRUPOS_DE_ICONOS, ICONOS } from '@/compartido/iconos/catalogo-de-iconos';

type PropiedadesDeFormulario = {
  readonly nombresUsados: readonly string[];
  readonly alAgregar: (categoria: CategoriaCapturada) => void;
  readonly textoDelBoton?: string;
};

export function FormularioDeCategoria({ nombresUsados, alAgregar, textoDelBoton = 'Agregar categoría' }: PropiedadesDeFormulario) {
  const [tono, setTono] = useState<Tono>('durazno');
  const [icono, setIcono] = useState(ICONOS[0] ?? '🍜');
  const [nombre, setNombre] = useState('');
  const [errores, setErrores] = useState<ErroresDeCampos>({});

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeCategoria, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    if (nombreUsado(nombresUsados, lectura.datos.nombre)) {
      setErrores({ nombre: 'Ya tienes una categoría con ese nombre.' });
      return;
    }
    setErrores({});
    setNombre('');
    alAgregar(lectura.datos);
  }

  return (
    <Formulario onSubmit={enviar} className="flex flex-col gap-3.5">
      <CampoOculto name="tono" value={tono} />
      <CampoOculto name="icono" value={icono} />
      <CampoDeTexto
        etiqueta="Nombre"
        name="nombre"
        placeholder="Comida"
        autoComplete="off"
        value={nombre}
        onChange={(evento) => {
          setNombre(evento.target.value);
        }}
        mensajeDeError={errores.nombre}
      />
      <SelectorDeTono nombre="tono-visible" valor={tono} alCambiar={setTono} />
      <SelectorDeIcono nombre="icono-visible" grupos={GRUPOS_DE_ICONOS} valor={icono} tono={tono} alCambiar={setIcono} />
      <div className="flex flex-col gap-1.5">
        <span className="px-1 text-sm font-medium text-tenue">Así se verá</span>
        <span>
          <PastillaDeCategoria nombre={nombre.trim() === '' ? 'Comida' : nombre.trim()} icono={icono} tono={tono} activa />
        </span>
      </div>
      <Boton type="submit" variante="secundario">
        {textoDelBoton}
      </Boton>
    </Formulario>
  );
}
