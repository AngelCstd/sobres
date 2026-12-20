'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { type Centavos, formatearMonto } from '@presupuestos/dominio/dinero';
import { type SubmitEvent, useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { GrupoDeTarjetas } from '@/compartido/ui/moleculas/grupo-de-tarjetas';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDeSobre, type SobreCapturado } from '../esquemas/sobre';
import { nombreUsado } from '../servicios/nombres';
import { TIPOS_DE_SOBRE } from '../servicios/textos-del-onboarding';

type TipoDeSobre = SobreCapturado['tipo'];

const EJEMPLO_DE_NOMBRE: Readonly<Record<TipoDeSobre, string>> = {
  gasto: 'Súper',
  ahorro: 'Veterinario de los gatos',
};

type PropiedadesDeFormulario = {
  readonly porRepartir: Centavos;
  readonly nombresUsados: readonly string[];
  readonly alAgregar: (sobre: SobreCapturado) => void;
};

export function FormularioDeSobre({ porRepartir, nombresUsados, alAgregar }: PropiedadesDeFormulario) {
  const [tipo, setTipo] = useState<TipoDeSobre>('gasto');
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const [vuelta, setVuelta] = useState(0);

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeSobre, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    if (nombreUsado(nombresUsados, lectura.datos.nombre)) {
      setErrores({ nombre: 'Ya tienes un sobre con ese nombre.' });
      return;
    }
    if (lectura.datos.asignado > porRepartir) {
      setErrores({ asignado: `Solo tienes ${formatearMonto(porRepartir)} por repartir. Pon menos o déjalo en 0.` });
      return;
    }
    setErrores({});
    alAgregar(lectura.datos);
    setVuelta((anterior) => anterior + 1);
  }

  return (
    <Formulario key={vuelta} onSubmit={enviar} className="flex flex-col gap-3.5">
      <CampoOculto name="tipo" value={tipo} />
      <CampoDeTexto etiqueta="Nombre" name="nombre" placeholder={EJEMPLO_DE_NOMBRE[tipo]} autoComplete="off" mensajeDeError={errores.nombre} />
      <GrupoDeTarjetas leyenda="¿Cómo funciona?" nombre="tipo-visible" opciones={TIPOS_DE_SOBRE} valor={tipo} alCambiar={setTipo} />
      <CampoDeTexto
        etiqueta="Meta por periodo"
        name="meta"
        inputMode="decimal"
        placeholder="3,000.00"
        ayuda="Cuánto quieres poner aquí cada periodo."
        mensajeDeError={errores.meta}
      />
      <CampoDeTexto
        etiqueta="Cuánto le pones hoy (opcional)"
        name="asignado"
        inputMode="decimal"
        placeholder="Igual que la meta"
        ayuda={`Sale de Por repartir. Hoy tienes ${formatearMonto(porRepartir)}.`}
        mensajeDeError={errores.asignado}
      />
      <Boton type="submit" variante="secundario">
        Agregar sobre
      </Boton>
    </Formulario>
  );
}
