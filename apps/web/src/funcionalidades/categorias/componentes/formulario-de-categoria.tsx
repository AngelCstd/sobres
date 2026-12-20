'use client';

import { useRouter } from 'next/navigation';
import { type SubmitEvent, useState } from 'react';
import { GRUPOS_DE_ICONOS } from '@/compartido/iconos/catalogo-de-iconos';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { PastillaDeCategoria } from '@/compartido/ui/atomos/pastilla-de-categoria';
import { useGuardado } from '@/compartido/ui/hooks/use-guardado';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { SelectorDeIcono } from '@/compartido/ui/moleculas/selector-de-icono';
import { SelectorDeTono } from '@/compartido/ui/moleculas/selector-de-tono';
import { ZonaDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import type { Tono } from '@/compartido/ui/tonos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { esquemaDeCategoriaCapturada } from '../esquemas/categorias';
import { useAccionesDeCategorias } from '../hooks/acciones-de-categorias';
import { textoDeLaBajaDeCategoria } from '../servicios/categorias';

export type CategoriaParaEditar = { readonly id: string; readonly nombre: string; readonly color: Tono | null; readonly icono: string | null };

export function FormularioDeCategoria({ categoria = null }: { readonly categoria?: CategoriaParaEditar | null }) {
  const acciones = useAccionesDeCategorias();
  const router = useRouter();
  const [tono, setTono] = useState<Tono | null>(categoria?.color ?? null);
  const [icono, setIcono] = useState<string | null>(categoria?.icono ?? null);
  const [nombre, setNombre] = useState(categoria?.nombre ?? '');
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const { ocupado, error, guardar } = useGuardado();

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeCategoriaCapturada, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    void guardar(() => (categoria === null ? acciones.crear(lectura.datos) : acciones.guardar(categoria.id, lectura.datos))).then((resultado) => {
      if (resultado?.tipo === 'listo') {
        router.replace(RUTAS.categorias);
      }
    });
  }

  return (
    <>
      <Formulario onSubmit={enviar}>
        {tono === null ? null : <CampoOculto name="color" value={tono} />}
        {icono === null ? null : <CampoOculto name="icono" value={icono} />}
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
        {errores.color === undefined ? null : <Alerta>{errores.color}</Alerta>}
        <SelectorDeIcono nombre="icono-visible" grupos={GRUPOS_DE_ICONOS} valor={icono} tono={tono} alCambiar={setIcono} />
        {errores.icono === undefined ? null : <Alerta>{errores.icono}</Alerta>}
        {tono === null || icono === null ? null : (
          <div className="flex flex-col gap-1.5">
            <span className="px-1 text-sm font-medium text-tenue">Así se verá</span>
            <span>
              <PastillaDeCategoria nombre={nombre.trim() === '' ? 'Comida' : nombre.trim()} icono={icono} tono={tono} activa />
            </span>
          </div>
        )}
        {error === null ? null : <Alerta>{error}</Alerta>}
        <Boton type="submit" disabled={ocupado} aria-busy={ocupado || undefined}>
          {ocupado ? 'Guardando…' : categoria === null ? 'Crear categoría' : 'Guardar cambios'}
        </Boton>
      </Formulario>
      {categoria === null ? null : (
        <ZonaDeBaja
          archivarTexto="Archivar categoría"
          eliminarTexto="Eliminar categoría"
          textoDe={(hoja) => textoDeLaBajaDeCategoria(hoja, categoria.nombre)}
          eliminar={() => acciones.eliminar(categoria.id)}
          archivar={() => acciones.archivar(categoria.id)}
          alTerminar={() => {
            router.replace(RUTAS.categorias);
          }}
        />
      )}
    </>
  );
}
