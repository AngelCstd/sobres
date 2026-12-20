'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { type SubmitEvent, useState } from 'react';
import { Aviso } from '@/compartido/ui/atomos/aviso';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { type CuentaCapturada, esquemaDeCuenta } from '../esquemas/cuenta';
import type { TipoDeCuenta } from '../servicios/onboarding';
import { nombreUsado } from '../servicios/nombres';
import { TIPOS_DE_CUENTA, textoDelTipo } from '../servicios/textos-del-onboarding';

type Relacion = 'meDebe' | 'leDebo' | 'aMano';

const RELACIONES: readonly { readonly valor: Relacion; readonly texto: string }[] = [
  { valor: 'meDebe', texto: 'Me debe' },
  { valor: 'leDebo', texto: 'Le debo' },
  { valor: 'aMano', texto: 'A mano' },
];

const EJEMPLO_DE_NOMBRE: Readonly<Record<TipoDeCuenta, string>> = {
  efectivo: 'BBVA débito',
  tarjeta: 'BBVA Azul',
  persona: 'Ian',
  ingreso: 'Sueldo',
};

type PropiedadesDeFormulario = {
  readonly tipoInicial?: TipoDeCuenta;
  readonly nombresUsados: readonly string[];
  readonly alAgregar: (cuenta: CuentaCapturada) => void;
};

export function FormularioDeCuenta({ tipoInicial = 'efectivo', nombresUsados, alAgregar }: PropiedadesDeFormulario) {
  const [tipo, setTipo] = useState<TipoDeCuenta>(tipoInicial);
  const [relacion, setRelacion] = useState<Relacion>('meDebe');
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const [vuelta, setVuelta] = useState(0);
  const { queEs, ejemplo } = textoDelTipo(tipo);

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeCuenta, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    if (nombreUsado(nombresUsados, lectura.datos.nombre)) {
      setErrores({ nombre: 'Ya tienes una cuenta con ese nombre.' });
      return;
    }
    setErrores({});
    alAgregar(lectura.datos);
    setVuelta((anterior) => anterior + 1);
  }

  return (
    <Formulario key={vuelta} onSubmit={enviar} className="flex flex-col gap-3.5">
      <CampoOculto name="tipo" value={tipo} />
      <GrupoDePastillas
        leyenda="¿Qué tipo es?"
        nombre="tipo-visible"
        opciones={TIPOS_DE_CUENTA}
        valor={tipo}
        alCambiar={(nuevo) => {
          setTipo(nuevo);
          setErrores({});
        }}
      />
      <Aviso titulo={queEs}>{ejemplo}</Aviso>
      <CampoDeTexto etiqueta="Nombre" name="nombre" placeholder={EJEMPLO_DE_NOMBRE[tipo]} autoComplete="off" mensajeDeError={errores.nombre} />
      {tipo === 'efectivo' && (
        <CampoDeTexto
          etiqueta="Cuánto tiene hoy"
          name="saldo"
          inputMode="decimal"
          placeholder="12,500.00"
          ayuda="Entra a Por repartir para que lo asignes a tus sobres."
          mensajeDeError={errores.saldo}
        />
      )}
      {tipo === 'tarjeta' && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <CampoDeTexto etiqueta="Día de corte" name="diaDeCorte" inputMode="numeric" placeholder="3" mensajeDeError={errores.diaDeCorte} />
            <CampoDeTexto etiqueta="Día límite de pago" name="diaLimite" inputMode="numeric" placeholder="23" mensajeDeError={errores.diaLimite} />
          </div>
          <CampoDeTexto etiqueta="Lo que debes hoy (opcional)" name="deuda" inputMode="decimal" placeholder="4,200.00" mensajeDeError={errores.deuda} />
        </>
      )}
      {tipo === 'persona' && (
        <>
          <CampoOculto name="relacion" value={relacion} />
          <GrupoDePastillas leyenda="Hoy, entre ustedes" nombre="relacion-visible" opciones={RELACIONES} valor={relacion} alCambiar={setRelacion} columnas={3} />
          {relacion !== 'aMano' && (
            <CampoDeTexto etiqueta="Cuánto" name="monto" inputMode="decimal" placeholder="500.00" mensajeDeError={errores.monto} />
          )}
        </>
      )}
      <Boton type="submit" variante="secundario">
        Agregar cuenta
      </Boton>
    </Formulario>
  );
}
