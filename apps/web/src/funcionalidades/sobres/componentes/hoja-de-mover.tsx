'use client';

import { leerMonto } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { MontoGrande } from '@/compartido/ui/moleculas/monto-grande';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { montoCorto } from '@/compartido/formato/montos';
import { nombreYDetalle } from '@/funcionalidades/registro/servicios/textos-del-registro';
import { useEnvioDeSobres } from '../hooks/use-envio-de-sobres';
import { errorDelOrigen, type OpcionDeSobre } from '../servicios/opciones-de-sobres';

type PropiedadesDeMover = {
  readonly opciones: readonly OpcionDeSobre[];
  readonly destinoInicial?: string;
  readonly alTerminar: (texto: string | null, grupoId?: string | null) => void;
};

export function HojaDeMover({ opciones, destinoInicial = '', alTerminar }: PropiedadesDeMover) {
  const { acciones, enviando, error, enviar } = useEnvioDeSobres();
  const [texto, setTexto] = useState('');
  const [origenId, setOrigenId] = useState('');
  const [destinoId, setDestinoId] = useState(destinoInicial);
  const monto = leerMonto(texto.trim());
  const origen = opciones.find((opcion) => opcion.valor === origenId);
  const errorDeOrigen = errorDelOrigen(origen, monto);
  const errorDeDestino = destinoId !== '' && destinoId === origenId ? 'Elige un sobre distinto al de origen.' : undefined;
  const listo = monto !== null && monto > 0n && origen !== undefined && destinoId !== '' && errorDeOrigen === undefined && errorDeDestino === undefined;

  return (
    <HojaInferior
      titulo="Mover dinero"
      alCerrar={() => {
        alTerminar(null);
      }}
    >
      <MontoGrande etiqueta="¿Cuánto mueves?" valor={texto} alCambiar={setTexto} ayuda="Toca para cambiar el monto" />
      <SelectorEnHoja etiqueta="De" opciones={opciones} valor={origenId} alCambiar={setOrigenId} mostrar={nombreYDetalle} mensajeDeError={errorDeOrigen} />
      <SelectorEnHoja etiqueta="A" opciones={opciones} valor={destinoId} alCambiar={setDestinoId} mostrar={nombreYDetalle} mensajeDeError={errorDeDestino} />
      <p className="m-0 px-1 text-[13px] text-marcador">Los sobres de ahorro también se pueden usar.</p>
      {error === null ? null : <Alerta>{error}</Alerta>}
      <Boton
        disabled={!listo || enviando}
        onClick={() => {
          if (!listo) {
            return;
          }
          void enviar((clave) => acciones.mover({ origenId, destinoId, montoCentavos: String(monto) }, clave)).then((salio) => {
            if (salio !== false) {
              alTerminar(`Listo, moviste ${montoCorto(monto)}`, salio.grupoId);
            }
          });
        }}
      >
        {enviando ? 'Moviendo…' : monto !== null && monto > 0n ? `Mover ${montoCorto(monto)}` : 'Mover dinero'}
      </Boton>
    </HojaInferior>
  );
}
