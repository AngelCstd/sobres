'use client';

import { type SubmitEvent, useState } from 'react';
import { GRUPOS_DE_ICONOS } from '@/compartido/iconos/catalogo-de-iconos';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { useGuardado } from '@/compartido/ui/hooks/use-guardado';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { SelectorDeIcono } from '@/compartido/ui/moleculas/selector-de-icono';
import { SelectorDeTono } from '@/compartido/ui/moleculas/selector-de-tono';
import type { Tono } from '@/compartido/ui/tonos';
import { type CategoriaEnviada, esquemaDeCategoriaCapturada } from '../esquemas/categorias';
import type { ResultadoDeCategoria } from '../servicios/categorias';

export type CategoriaCreada = { readonly id: string; readonly nombre: string; readonly tono: Tono; readonly icono: string };

type PropiedadesDeLaHoja = {
  readonly crear: (categoria: CategoriaEnviada) => Promise<ResultadoDeCategoria>;
  readonly alCrear: (categoria: CategoriaCreada) => void;
  readonly alCerrar: () => void;
};

export function HojaDeNuevaCategoria({ crear, alCrear, alCerrar }: PropiedadesDeLaHoja) {
  const [tono, setTono] = useState<Tono | null>(null);
  const [icono, setIcono] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const { ocupado, error, guardar } = useGuardado();

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    evento.stopPropagation();
    const lectura = leerFormulario(esquemaDeCategoriaCapturada, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    const { nombre, color, icono: elegido } = lectura.datos;
    void guardar(() => crear(lectura.datos)).then((resultado) => {
      if (resultado?.tipo === 'listo') {
        alCrear({ id: resultado.id, nombre, tono: color, icono: elegido });
      }
    });
  }

  return (
    <HojaInferior titulo="Nueva categoría" alCerrar={alCerrar}>
      <Formulario onSubmit={enviar} className="flex flex-col gap-3.5">
        {tono === null ? null : <CampoOculto name="color" value={tono} />}
        {icono === null ? null : <CampoOculto name="icono" value={icono} />}
        <CampoDeTexto etiqueta="Nombre" name="nombre" placeholder="Comida" autoComplete="off" mensajeDeError={errores.nombre} />
        <SelectorDeTono nombre="tono-de-la-nueva" valor={tono} alCambiar={setTono} />
        {errores.color === undefined ? null : <Alerta>{errores.color}</Alerta>}
        <SelectorDeIcono nombre="icono-de-la-nueva" grupos={GRUPOS_DE_ICONOS} valor={icono} tono={tono} alCambiar={setIcono} />
        {errores.icono === undefined ? null : <Alerta>{errores.icono}</Alerta>}
        {error === null ? null : <Alerta>{error}</Alerta>}
        <Boton type="submit" disabled={ocupado} aria-busy={ocupado || undefined}>
          {ocupado ? 'Guardando…' : 'Crear categoría'}
        </Boton>
      </Formulario>
    </HojaInferior>
  );
}
