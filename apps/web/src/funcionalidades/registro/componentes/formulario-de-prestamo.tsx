'use client';

import { type SubmitEvent, useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { MontoGrande } from '@/compartido/ui/moleculas/monto-grande';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { montoCorto } from '@/compartido/formato/montos';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { HojaDeNuevaPersona } from '@/funcionalidades/onboarding/componentes/hoja-de-nueva-persona';
import { usePersonaElegida } from '@/funcionalidades/onboarding/hooks/use-persona-elegida';
import { AYUDA_DEL_PRESTAMO_CON_TARJETA, prestamoSinSobre } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';
import { esquemaDePrestamo } from '../esquemas/formularios';
import { useCuentasNuevas } from '../hooks/use-cuentas-nuevas';
import type { CatalogoDeRegistro } from '../servicios/catalogo-de-registro';
import { descripcionODefecto, type DireccionDelPrestamo, pedidoDePrestamo } from '../servicios/pedidos-de-registro';
import { nombreDe, nombreYDetalle } from '../servicios/textos-del-registro';
import { BotonDeGuardar } from './boton-de-guardar';
import type { InicialDe } from '../servicios/inicial-del-registro';
import type { Captura } from './pantalla-del-registro';
import { PieDeNueva } from './pie-de-nueva';

const DIRECCIONES: readonly { readonly valor: DireccionDelPrestamo; readonly texto: string }[] = [
  { valor: 'yo_preste', texto: 'Yo presté' },
  { valor: 'me_prestaron', texto: 'Me prestaron' },
];

type PropiedadesDelPrestamo = { readonly catalogo: CatalogoDeRegistro; readonly captura: Captura; readonly fecha: string; readonly inicial?: InicialDe<'prestamo'> };

export function FormularioDePrestamo({ catalogo, captura, fecha, inicial }: PropiedadesDelPrestamo) {
  const personas = useCuentasNuevas(catalogo.personas, 'persona', 'Están a mano');
  const persona = usePersonaElegida(personas.opciones, inicial?.personaId ?? '', personas.agregar);
  const [direccion, setDireccion] = useState<DireccionDelPrestamo | ''>(inicial?.direccion ?? '');
  const [cuentaId, setCuentaId] = useState(inicial?.cuentaId ?? '');
  const [sobreId, setSobreId] = useState(inicial?.sobreId ?? '');
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const mePrestaron = direccion === 'me_prestaron';
  const cuentas = mePrestaron ? catalogo.efectivo : catalogo.cuentas;
  const cuentaElegida = cuentas.some((opcion) => opcion.valor === cuentaId) ? cuentaId : '';
  const conTarjeta = !mePrestaron && prestamoSinSobre(cuentaElegida, catalogo.tarjetas);

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDePrestamo, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    const { datos } = lectura;
    const nombre = nombreDe(personas.opciones, datos.personaId);
    const yoPreste = datos.direccion === 'yo_preste';
    captura.guardar(
      pedidoDePrestamo({ ...datos, descripcion: descripcionODefecto(datos.descripcion, yoPreste ? `Préstamo a ${nombre}` : `Préstamo de ${nombre}`) }),
      { texto: yoPreste ? `Listo, le prestaste ${montoCorto(datos.monto)} a ${nombre}` : `Listo, ${nombre} te prestó ${montoCorto(datos.monto)}` },
    );
  }

  return (
    <Formulario onSubmit={enviar} className="flex flex-1 flex-col gap-4">
      <CampoOculto name="fecha" value={fecha} />
      <CampoOculto name="direccion" value={direccion} />
      <CampoOculto name="personaId" value={persona.personaId} />
      <CampoOculto name="cuentaId" value={cuentaElegida} />
      <CampoOculto name="sobreId" value={mePrestaron || conTarjeta ? '' : sobreId} />
      <CampoOculto name="conTarjeta" value={conTarjeta ? 'si' : ''} />
      <div className="flex flex-col gap-1.5">
        <GrupoDePastillas<DireccionDelPrestamo | ''> leyenda="¿Qué pasó?" nombre="direccion-visible" opciones={inicial === undefined ? DIRECCIONES : DIRECCIONES.filter((opcion) => opcion.valor === inicial.direccion)} valor={direccion} alCambiar={setDireccion} />
        {errores.direccion === undefined ? null : <span className="px-1 text-[13px] text-peligro-texto">{errores.direccion}</span>}
      </div>
      <MontoGrande
        etiqueta="¿Cuánto?"
        {...(inicial === undefined ? {} : { inicial: inicial.monto })}
        descripcion={{ nombre: 'descripcion', etiqueta: 'Descripción', placeholder: 'Ej. Para el boleto del concierto', ...(inicial === undefined ? {} : { inicial: inicial.descripcion }) }}
        mensajeDeError={errores.monto}
      />
      {personas.error === null ? null : <Alerta>{personas.error}</Alerta>}
      <SelectorEnHoja
        etiqueta={mePrestaron ? '¿Quién te prestó?' : '¿A quién?'}
        tituloDeLaHoja={mePrestaron ? '¿Quién te prestó?' : '¿A quién le prestaste?'}
        opciones={personas.opciones}
        valor={persona.personaId}
        alCambiar={persona.elegir}
        mensajeDeError={errores.personaId}
        pie={(cerrar) => <PieDeNueva texto="+ Nueva persona" alPedir={persona.pedirNueva} cerrar={cerrar} />}
      />
      <SelectorEnHoja
        etiqueta={mePrestaron ? '¿A qué cuenta entró?' : '¿De qué cuenta salió?'}
        opciones={cuentas}
        valor={cuentaElegida}
        alCambiar={setCuentaId}
        mensajeDeError={errores.cuentaId}
      />
      {conTarjeta ? <p className="m-0 px-1 text-[13px] leading-snug text-tenue">{AYUDA_DEL_PRESTAMO_CON_TARJETA}</p> : null}
      {mePrestaron || conTarjeta ? null : (
        <SelectorEnHoja
          etiqueta="¿De qué sobre?"
          opciones={catalogo.sobresParaPrestar}
          valor={sobreId}
          alCambiar={setSobreId}
          mostrar={nombreYDetalle}
          ayuda="Cuando te pague, entra a Por repartir."
          mensajeDeError={errores.sobreId}
        />
      )}
      <BotonDeGuardar captura={captura} texto="Registrar préstamo" />
      {persona.pidiendo ? <HojaDeNuevaPersona nombresUsados={personas.nombres} alAgregar={persona.agregarNueva} alCerrar={persona.cancelarNueva} /> : null}
    </Formulario>
  );
}
