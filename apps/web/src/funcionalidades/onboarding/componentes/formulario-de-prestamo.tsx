'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { centavos, formatearMonto, leerMonto } from '@presupuestos/dominio/dinero';
import { type SubmitEvent, useState } from 'react';
import { Aviso } from '@/compartido/ui/atomos/aviso';
import { Boton } from '@/compartido/ui/atomos/boton';
import { AreaDeTexto } from '@/compartido/ui/moleculas/area-de-texto';
import { CampoDeFecha } from '@/compartido/ui/moleculas/campo-de-fecha';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { ListaDeOpciones } from '@/compartido/ui/moleculas/lista-de-opciones';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDePrestamo, type PrestamoCapturado } from '../esquemas/prestamo';
import { type CatalogoDelPago, nombreEnElCatalogo } from '../servicios/catalogo-del-pago';
import { usePersonaElegida } from '../hooks/use-persona-elegida';
import { EleccionDePersona } from './eleccion-de-persona';
import { HojaDeNuevaPersona } from './hoja-de-nueva-persona';

type PropiedadesDeFormulario = {
  readonly catalogo: CatalogoDelPago;
  readonly fechaSugerida: string;
  readonly periodo: { readonly inicia: string; readonly termina: string };
  readonly nombresUsados: readonly string[];
  readonly loQueTeDebe: (personaId: string) => bigint;
  readonly alAgregarPersona: (nombre: string) => void;
  readonly alRegistrar: (prestamo: PrestamoCapturado) => void;
};

export function FormularioDePrestamo(propiedades: PropiedadesDeFormulario) {
  const { catalogo, periodo } = propiedades;
  const persona = usePersonaElegida(catalogo.personas, '', propiedades.alAgregarPersona);
  const { personaId } = persona;
  const [cuentaId, setCuentaId] = useState('');
  const [sobreId, setSobreId] = useState('');
  const [monto, setMonto] = useState('');
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const prestado = leerMonto(monto);
  const despues = centavos(propiedades.loQueTeDebe(personaId) + (prestado !== null && prestado > 0n ? prestado : 0n));

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDePrestamo, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    if (lectura.datos.fecha < periodo.inicia || lectura.datos.fecha > periodo.termina) {
      setErrores({ fecha: 'Elige una fecha dentro de tu periodo.' });
      return;
    }
    propiedades.alRegistrar(lectura.datos);
  }

  return (
    <Formulario onSubmit={enviar} className="flex flex-col gap-3.5">
      <CampoOculto name="personaId" value={personaId} />
      <CampoOculto name="cuentaId" value={cuentaId} />
      <CampoOculto name="sobreId" value={sobreId} />
      <EleccionDePersona
        leyenda="A quién"
        personas={catalogo.personas}
        valor={personaId}
        mensajeDeError={errores.personaId}
        alCambiar={persona.elegir}
        alPedirNueva={persona.pedirNueva}
      />
      <ListaDeOpciones leyenda="Sale de la cuenta" nombre="cuenta-visible" opciones={catalogo.cuentas} valor={cuentaId} alCambiar={setCuentaId} mensajeDeError={errores.cuentaId} />
      <ListaDeOpciones
        leyenda="Sale del sobre"
        nombre="sobre-visible"
        opciones={catalogo.sobresParaPrestar}
        valor={sobreId}
        alCambiar={setSobreId}
        mensajeDeError={errores.sobreId}
      />
      <CampoDeTexto
        etiqueta="Cuánto"
        name="monto"
        inputMode="decimal"
        placeholder="2,500.00"
        value={monto}
        onChange={(evento) => {
          setMonto(evento.target.value);
        }}
        mensajeDeError={errores.monto}
      />
      <div className="grid grid-cols-2 gap-2.5">
        <CampoDeFecha etiqueta="Fecha" name="fecha" min={periodo.inicia} max={periodo.termina} defaultValue={propiedades.fechaSugerida} mensajeDeError={errores.fecha} />
        <CampoDeTexto etiqueta="Descripción" name="descripcion" placeholder="Cena" autoComplete="off" mensajeDeError={errores.descripcion} />
      </div>
      <AreaDeTexto etiqueta="Nota (opcional)" name="nota" placeholder="Me paga el viernes" mensajeDeError={errores.nota} />
      {personaId !== '' && <Aviso>Después de esto, {nombreEnElCatalogo(catalogo.personas, personaId)} te deberá {formatearMonto(despues)}.</Aviso>}
      <Boton type="submit">Registrar préstamo</Boton>
      {persona.pidiendo && (
        <HojaDeNuevaPersona nombresUsados={propiedades.nombresUsados} alAgregar={persona.agregarNueva} alCerrar={persona.cancelarNueva} />
      )}
    </Formulario>
  );
}
