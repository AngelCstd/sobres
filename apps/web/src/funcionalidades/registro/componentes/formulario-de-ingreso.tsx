'use client';

import { type SubmitEvent, useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { MontoGrande } from '@/compartido/ui/moleculas/monto-grande';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { montoCorto } from '@/compartido/formato/montos';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { HojaDeNuevaPersona } from '@/funcionalidades/onboarding/componentes/hoja-de-nueva-persona';
import { usePersonaElegida } from '@/funcionalidades/onboarding/hooks/use-persona-elegida';
import { esquemaDeIngreso } from '../esquemas/formularios';
import { useCuentasNuevas } from '../hooks/use-cuentas-nuevas';
import type { CatalogoDeRegistro } from '../servicios/catalogo-de-registro';
import { descripcionODefecto, pedidoDeIngreso } from '../servicios/pedidos-de-registro';
import { nombreDe, sinSobreDespues } from '../servicios/textos-del-registro';
import { BotonDeGuardar } from './boton-de-guardar';
import type { InicialDe } from '../servicios/inicial-del-registro';
import type { Captura } from './pantalla-del-registro';
import { PieDeNueva } from './pie-de-nueva';

type PropiedadesDelIngreso = { readonly catalogo: CatalogoDeRegistro; readonly captura: Captura; readonly fecha: string; readonly inicial?: InicialDe<'ingreso'> };

export function FormularioDeIngreso({ catalogo, captura, fecha, inicial }: PropiedadesDelIngreso) {
  const fuentes = useCuentasNuevas(catalogo.fuentes, 'ingreso', 'De dónde te llega dinero');
  const fuente = usePersonaElegida(fuentes.opciones, inicial?.fuenteId ?? '', fuentes.agregar);
  const [cuentaId, setCuentaId] = useState(inicial?.cuentaId ?? '');
  const [errores, setErrores] = useState<ErroresDeCampos>({});

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeIngreso, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    const { datos } = lectura;
    const cuenta = nombreDe(catalogo.efectivo, datos.cuentaId);
    captura.guardar(pedidoDeIngreso({ ...datos, descripcion: descripcionODefecto(datos.descripcion, nombreDe(fuentes.opciones, datos.fuenteId)) }), {
      texto: `Listo, entraron ${montoCorto(datos.monto)}`,
      ingreso: { entraron: montoCorto(datos.monto), cuenta, sinSobre: sinSobreDespues(catalogo.porRepartir, datos.monto) },
    });
  }

  return (
    <Formulario onSubmit={enviar} className="flex flex-1 flex-col gap-4">
      <CampoOculto name="fecha" value={fecha} />
      <CampoOculto name="fuenteId" value={fuente.personaId} />
      <CampoOculto name="cuentaId" value={cuentaId} />
      <MontoGrande
        etiqueta="¿Cuánto te llegó?"
        {...(inicial === undefined ? {} : { inicial: inicial.monto })}
        descripcion={{ nombre: 'descripcion', etiqueta: 'Descripción', placeholder: 'Ej. Sueldo quincena', ...(inicial === undefined ? {} : { inicial: inicial.descripcion }) }}
        mensajeDeError={errores.monto}
      />
      {fuentes.error === null ? null : <Alerta>{fuentes.error}</Alerta>}
      <SelectorEnHoja
        etiqueta="¿De dónde vino?"
        opciones={fuentes.opciones}
        valor={fuente.personaId}
        alCambiar={fuente.elegir}
        mensajeDeError={errores.fuenteId}
        pie={(cerrar) => <PieDeNueva texto="+ Nueva fuente" alPedir={fuente.pedirNueva} cerrar={cerrar} />}
      />
      <SelectorEnHoja etiqueta="¿A qué cuenta entró?" opciones={catalogo.efectivo} valor={cuentaId} alCambiar={setCuentaId} mensajeDeError={errores.cuentaId} />
      <CampoDeTexto etiqueta="Notas (opcional)" name="nota" placeholder="Escribe algo…" defaultValue={inicial?.nota} autoComplete="off" mensajeDeError={errores.nota} />
      <BotonDeGuardar captura={captura} texto="Guardar ingreso" />
      {fuente.pidiendo ? (
        <HojaDeNuevaPersona titulo="Nueva fuente" ejemplo="Sueldo" nombresUsados={fuentes.nombres} alAgregar={fuente.agregarNueva} alCerrar={fuente.cancelarNueva} />
      ) : null}
    </Formulario>
  );
}
