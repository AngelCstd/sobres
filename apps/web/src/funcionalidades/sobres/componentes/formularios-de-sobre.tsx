'use client';

import { useRouter } from 'next/navigation';
import { type SubmitEvent, useState } from 'react';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { useGuardado } from '@/compartido/ui/hooks/use-guardado';
import { AreaDeTexto } from '@/compartido/ui/moleculas/area-de-texto';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { SelectorDeIcono } from '@/compartido/ui/moleculas/selector-de-icono';
import { GRUPOS_DE_ICONOS } from '@/compartido/iconos/catalogo-de-iconos';
import { GrupoDeTarjetas } from '@/compartido/ui/moleculas/grupo-de-tarjetas';
import { ZonaDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { TIPOS_DE_SOBRE } from '@/funcionalidades/onboarding/servicios/textos-del-onboarding';
import { esquemaDeCambiosDeSobre, esquemaDeSobreNuevo, LARGO_DE_LA_DESCRIPCION } from '../esquemas/sobre-nuevo';
import { useEdicionDeSobres } from '../hooks/edicion-de-sobres';
import { textoDeLaBajaDelSobre } from '../servicios/guardar-sobres';

type TipoDeSobre = 'gasto' | 'ahorro';

const AYUDA_DE_LA_META: Readonly<Record<TipoDeSobre, string>> = {
  gasto: 'Cuánto quieres poner aquí cada periodo para gastar.',
  ahorro: 'Cuánto quieres apartar cada periodo. Lo que pones se queda y crece.',
};

function CampoDeMeta({ tipo, valor, error }: { readonly tipo: TipoDeSobre; readonly valor?: string; readonly error: string | undefined }) {
  return (
    <CampoDeTexto
      etiqueta="Meta por periodo"
      name="meta"
      inputMode="decimal"
      placeholder="3,000.00"
      {...(valor === undefined ? {} : { defaultValue: valor })}
      ayuda={AYUDA_DE_LA_META[tipo]}
      mensajeDeError={error}
    />
  );
}

function CampoDeDescripcion({ inicial, error }: { readonly inicial: string; readonly error: string | undefined }) {
  const [texto, setTexto] = useState(inicial);
  return (
    <div className="flex flex-col gap-1">
      <AreaDeTexto
        etiqueta="Descripción (opcional)"
        name="descripcion"
        rows={2}
        maxLength={LARGO_DE_LA_DESCRIPCION}
        placeholder="Ej. Claude, Antigravity"
        value={texto}
        onChange={(evento) => {
          setTexto(evento.currentTarget.value);
        }}
        mensajeDeError={error}
      />
      <span aria-live="polite" className="self-end px-1 text-xs text-marcador">
        {`${String(texto.length)}/${String(LARGO_DE_LA_DESCRIPCION)}`}
      </span>
    </div>
  );
}

function ElegirEmoji({ valor, alCambiar }: { readonly valor: string | null; readonly alCambiar: (icono: string) => void }) {
  return (
    <>
      {valor === null ? null : <CampoOculto name="icono" value={valor} />}
      <SelectorDeIcono nombre="icono-visible" leyenda="Elige un emoji (opcional)" grupos={GRUPOS_DE_ICONOS} valor={valor} alCambiar={alCambiar} />
    </>
  );
}

export function FormularioDeSobreNuevo() {
  const acciones = useEdicionDeSobres();
  const router = useRouter();
  const [tipo, setTipo] = useState<TipoDeSobre | null>(null);
  const [icono, setIcono] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const { ocupado, error, guardar } = useGuardado();

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeSobreNuevo, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    void guardar(() => acciones.crear(lectura.datos)).then((resultado) => {
      if (resultado?.tipo === 'listo') {
        router.replace(RUTAS.sobre(resultado.id));
      }
    });
  }

  return (
    <Formulario onSubmit={enviar}>
      <p className="m-0 px-1 text-[15px] leading-relaxed text-tenue">Un sobre es para qué apartas tu dinero: comida, internet, vacaciones.</p>
      {tipo === null ? null : <CampoOculto name="tipo" value={tipo} />}
      <GrupoDeTarjetas
        leyenda="¿Cómo funciona?"
        nombre="tipo-visible"
        opciones={TIPOS_DE_SOBRE}
        valor={tipo}
        alCambiar={(nuevo) => {
          setTipo(nuevo);
          setErrores({});
        }}
      />
      {errores.tipo === undefined ? null : <Alerta>{errores.tipo}</Alerta>}
      {tipo === null ? null : (
        <>
          <CampoDeTexto etiqueta="Nombre" name="nombre" placeholder={tipo === 'gasto' ? 'Súper' : 'Vacaciones'} autoComplete="off" mensajeDeError={errores.nombre} />
          <CampoDeMeta tipo={tipo} error={errores.meta} />
          <CampoDeDescripcion inicial="" error={errores.descripcion} />
          <ElegirEmoji valor={icono} alCambiar={setIcono} />
        </>
      )}
      {error === null ? null : <Alerta>{error}</Alerta>}
      <Boton type="submit" disabled={ocupado} aria-busy={ocupado || undefined}>
        {ocupado ? 'Guardando…' : 'Crear sobre'}
      </Boton>
    </Formulario>
  );
}

export type SobreParaEditar = { readonly id: string; readonly tipo: TipoDeSobre; readonly nombre: string; readonly meta: string; readonly icono: string | null; readonly descripcion?: string | null };

export function EditarSobre({ sobre }: { readonly sobre: SobreParaEditar }) {
  const acciones = useEdicionDeSobres();
  const router = useRouter();
  const [icono, setIcono] = useState<string | null>(sobre.icono);
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const { ocupado, error, guardar } = useGuardado();

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeCambiosDeSobre, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    const { descripcion, ...resto } = lectura.datos;
    const antes = sobre.descripcion ?? null;
    void guardar(() => acciones.guardar(sobre.id, descripcion === antes ? resto : lectura.datos)).then((resultado) => {
      if (resultado?.tipo === 'listo') {
        router.replace(RUTAS.sobre(sobre.id));
      }
    });
  }

  return (
    <>
      <Formulario onSubmit={enviar}>
        <CampoDeTexto etiqueta="Nombre" name="nombre" defaultValue={sobre.nombre} autoComplete="off" mensajeDeError={errores.nombre} />
        <CampoDeMeta tipo={sobre.tipo} valor={sobre.meta} error={errores.meta} />
        <CampoDeDescripcion inicial={sobre.descripcion ?? ''} error={errores.descripcion} />
        <ElegirEmoji valor={icono} alCambiar={setIcono} />
        {error === null ? null : <Alerta>{error}</Alerta>}
        <Boton type="submit" disabled={ocupado} aria-busy={ocupado || undefined}>
          {ocupado ? 'Guardando…' : 'Guardar cambios'}
        </Boton>
      </Formulario>
      <ZonaDeBaja
        archivarTexto="Archivar sobre"
        eliminarTexto="Eliminar sobre"
        textoDe={(hoja) => textoDeLaBajaDelSobre(hoja, sobre.nombre)}
        eliminar={() => acciones.eliminar(sobre.id)}
        archivar={() => acciones.archivar(sobre.id)}
        alTerminar={() => {
          router.replace(RUTAS.sobres);
        }}
      />
    </>
  );
}
