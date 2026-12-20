'use client';

import { leerMonto } from '@presupuestos/dominio/dinero';
import { type SubmitEvent, useState } from 'react';
import { BotonRedondo } from '@/compartido/ui/atomos/boton-redondo';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { IconoEntreCuentas } from '@/compartido/ui/atomos/iconos';
import { MontoGrande } from '@/compartido/ui/moleculas/monto-grande';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { montoCorto } from '@/compartido/formato/montos';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDeTransferencia } from '../esquemas/formularios';
import type { CatalogoDeRegistro } from '../servicios/catalogo-de-registro';
import { descripcionODefecto, pedidoDeTransferencia } from '../servicios/pedidos-de-registro';
import { nombreDe, nombreYSaldo, textoDelBotonDePasar } from '../servicios/textos-del-registro';
import { BotonDeGuardar } from './boton-de-guardar';
import type { InicialDe } from '../servicios/inicial-del-registro';
import type { Captura } from './pantalla-del-registro';

type PropiedadesDeLaTransferencia = { readonly catalogo: CatalogoDeRegistro; readonly captura: Captura; readonly fecha: string; readonly inicial?: InicialDe<'transferencia'> };

export function FormularioDeTransferencia({ catalogo, captura, fecha, inicial }: PropiedadesDeLaTransferencia) {
  const [monto, setMonto] = useState(inicial?.monto ?? '');
  const [origenId, setOrigenId] = useState(inicial?.origenId ?? '');
  const [destinoId, setDestinoId] = useState(inicial?.destinoId ?? '');
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const cuentas = catalogo.cuentas;

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeTransferencia, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    const { datos } = lectura;
    const porDefecto = `De ${nombreDe(cuentas, datos.origenId)} a ${nombreDe(cuentas, datos.destinoId)}`;
    captura.guardar(pedidoDeTransferencia({ ...datos, descripcion: descripcionODefecto(datos.descripcion, porDefecto) }), {
      texto: `Listo, pasaste ${montoCorto(datos.monto)}`,
    });
  }

  return (
    <Formulario onSubmit={enviar} className="flex flex-1 flex-col gap-4">
      <CampoOculto name="fecha" value={fecha} />
      <CampoOculto name="origenId" value={origenId} />
      <CampoOculto name="destinoId" value={destinoId} />
      <MontoGrande
        etiqueta="¿Cuánto pasas?"
        valor={monto}
        alCambiar={setMonto}
        descripcion={{ nombre: 'descripcion', etiqueta: 'Descripción', placeholder: 'Ej. Retiro del cajero', ...(inicial === undefined ? {} : { inicial: inicial.descripcion }) }}
        mensajeDeError={errores.monto}
      />
      <SelectorEnHoja etiqueta="Sale de" opciones={cuentas} valor={origenId} alCambiar={setOrigenId} mostrar={nombreYSaldo} mensajeDeError={errores.origenId} />
      <div className="-my-2 flex justify-center">
        <BotonRedondo
          etiqueta="Invertir las cuentas"
          onClick={() => {
            setOrigenId(destinoId);
            setDestinoId(origenId);
          }}
        >
          <IconoEntreCuentas tamano={18} className="rotate-90" />
        </BotonRedondo>
      </div>
      <SelectorEnHoja etiqueta="Entra a" opciones={cuentas} valor={destinoId} alCambiar={setDestinoId} mostrar={nombreYSaldo} mensajeDeError={errores.destinoId} />
      <p className="m-0 px-1 text-[13px] leading-snug text-marcador">Pasar entre tus cuentas no cambia tus sobres: el dinero sigue siendo el mismo.</p>
      <BotonDeGuardar captura={captura} texto={textoDelBotonDePasar(leerMonto(monto.trim()))} />
    </Formulario>
  );
}
