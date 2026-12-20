'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { type Centavos, formatearMonto } from '@presupuestos/dominio/dinero';
import { type SubmitEvent, useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoDeFecha } from '@/compartido/ui/moleculas/campo-de-fecha';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { ListaDeOpciones } from '@/compartido/ui/moleculas/lista-de-opciones';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDeEncabezado } from '../esquemas/encabezado-de-pago';
import { type EncabezadoDePago, errorDelTotal } from '../servicios/borrador-de-pago';
import type { OpcionDelCatalogo } from '../servicios/catalogo-del-pago';

type PropiedadesDeHoja = {
  readonly titulo: string;
  readonly encabezado: EncabezadoDePago;
  readonly cuentas: readonly OpcionDelCatalogo[];
  readonly periodo: { readonly inicia: string; readonly termina: string };
  readonly partesFijas: Centavos;
  readonly alGuardar: (encabezado: EncabezadoDePago) => void;
  readonly alCerrar: () => void;
  readonly conFecha?: boolean;
};

export function HojaDeEncabezado({ titulo, encabezado, cuentas, periodo, partesFijas, alGuardar, alCerrar, conFecha = true }: PropiedadesDeHoja) {
  const [cuentaId, setCuentaId] = useState(encabezado.cuentaId);
  const [errores, setErrores] = useState<ErroresDeCampos>({});

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeEncabezado, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    if (lectura.datos.fecha < periodo.inicia || lectura.datos.fecha > periodo.termina) {
      setErrores({ fecha: 'Elige una fecha dentro de tu periodo.' });
      return;
    }
    const totalCorto = errorDelTotal(lectura.datos.total, partesFijas);
    if (totalCorto !== null) {
      setErrores({ total: totalCorto });
      return;
    }
    alGuardar(lectura.datos);
  }

  return (
    <HojaInferior titulo={titulo} alCerrar={alCerrar}>
      <Formulario onSubmit={enviar} className="flex flex-col gap-3.5">
        <CampoOculto name="cuentaId" value={cuentaId} />
        <CampoDeTexto
          etiqueta="¿Cuánto pagaste en total?"
          name="total"
          inputMode="decimal"
          placeholder="350.00"
          defaultValue={encabezado.total > 0n ? formatearMonto(encabezado.total).replace('$', '') : ''}
          mensajeDeError={errores.total}
        />
        <ListaDeOpciones
          leyenda={conFecha ? 'Con qué pagaste (cuenta)' : 'Pagaste con'}
          nombre="cuenta-visible"
          opciones={cuentas}
          valor={cuentaId}
          alCambiar={setCuentaId}
          mensajeDeError={errores.cuentaId}
        />
        {conFecha ? (
          <CampoDeFecha
            etiqueta="Fecha"
            name="fecha"
            min={periodo.inicia}
            max={periodo.termina}
            defaultValue={encabezado.fecha}
            mensajeDeError={errores.fecha}
          />
        ) : (
          <CampoOculto name="fecha" value={encabezado.fecha} />
        )}
        <CampoDeTexto
          etiqueta="Descripción"
          name="descripcion"
          placeholder="Tacos con Ian"
          autoComplete="off"
          defaultValue={encabezado.descripcion}
          mensajeDeError={errores.descripcion}
        />
        <Boton type="submit">Listo</Boton>
      </Formulario>
    </HojaInferior>
  );
}
