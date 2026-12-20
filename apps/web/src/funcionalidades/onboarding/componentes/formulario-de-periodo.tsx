'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { type SubmitEvent, useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoDeFecha } from '@/compartido/ui/moleculas/campo-de-fecha';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDePeriodo, fechaComoDia, fechasDeLaOpcion, type OpcionDeFechas, opcionDe } from '../esquemas/periodo';
import type { PeriodoDemo } from '../servicios/onboarding';

const OPCIONES_DE_FECHAS: readonly { readonly valor: OpcionDeFechas; readonly texto: string }[] = [
  { valor: 'mes', texto: 'Este mes' },
  { valor: 'quincena', texto: 'Esta quincena' },
  { valor: 'otras', texto: 'Otras fechas' },
];

type PropiedadesDeFormulario = {
  readonly sugerido: PeriodoDemo;
  readonly guardado: PeriodoDemo | null;
  readonly hoy: string;
  readonly alGuardar: (periodo: PeriodoDemo) => void;
  readonly textoDelBoton?: string;
  readonly guardando?: boolean;
};

export function FormularioDePeriodo({ sugerido, guardado, hoy, alGuardar, textoDelBoton, guardando = false }: PropiedadesDeFormulario) {
  const dia = fechaComoDia(hoy);
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const [opcion, setOpcion] = useState<OpcionDeFechas>(guardado === null ? 'mes' : opcionDe(guardado, dia));
  const valores = guardado ?? sugerido;

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDePeriodo, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    alGuardar(lectura.datos);
  }

  return (
    <Formulario onSubmit={enviar} className="flex flex-1 flex-col gap-3.5">
      <GrupoDePastillas leyenda="Elige tus fechas" nombre="opcion" opciones={OPCIONES_DE_FECHAS} valor={opcion} alCambiar={setOpcion} columnas={3} />
      {opcion === 'otras' ? (
        <div className="grid grid-cols-2 gap-2.5">
          <CampoDeFecha etiqueta="Desde" name="inicia" defaultValue={valores.inicia} mensajeDeError={errores.inicia} />
          <CampoDeFecha etiqueta="Hasta" name="termina" defaultValue={valores.termina} mensajeDeError={errores.termina} />
        </div>
      ) : (
        <>
          <CampoOculto name="inicia" value={fechasDeLaOpcion(opcion, dia).inicia} />
          <CampoOculto name="termina" value={fechasDeLaOpcion(opcion, dia).termina} />
        </>
      )}
      <CampoDeTexto
        etiqueta="¿Cómo le llamamos? (opcional)"
        name="nombre"
        defaultValue={guardado?.nombre ?? ''}
        placeholder={sugerido.nombre}
        ayuda="Si lo dejas vacío, usamos el mes."
        mensajeDeError={errores.nombre}
      />
      <div className="mt-auto">
        <Boton type="submit" disabled={guardando} aria-busy={guardando || undefined}>
          {guardando ? 'Guardando…' : (textoDelBoton ?? (guardado === null ? 'Empezar a planear' : 'Guardar cambios'))}
        </Boton>
      </div>
    </Formulario>
  );
}
