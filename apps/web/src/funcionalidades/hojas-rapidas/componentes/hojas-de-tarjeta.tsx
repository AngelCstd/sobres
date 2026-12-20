'use client';

import { leerMonto } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { montoCorto } from '@/compartido/formato/montos';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { nombreYDetalle } from '@/funcionalidades/registro/servicios/textos-del-registro';
import { montoParaEditar } from '@/funcionalidades/sobres/servicios/guardar-sobres';
import { errorDelOrigen } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { useEnvioRapido } from '../hooks/use-envio-rapido';
import { ayudaDelPago, type DatosDeTarjeta, faltaPorApartar, pedidoDeApartar, pedidoDePagarTarjeta, repartoDelPago, sugerenciasDePago } from '../servicios/hojas-rapidas';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { HojaRapida } from './hoja-rapida';

type PropiedadesDeTarjeta = {
  readonly tarjeta: { readonly id: string; readonly nombre: string };
  readonly estado: DatosDeTarjeta & { readonly pagoId: string | null };
  readonly datos: DatosRapidos;
  readonly alCerrar: () => void;
  readonly conEnlace?: boolean;
};

export function HojaPagarTarjeta({ tarjeta, estado, datos, alCerrar }: PropiedadesDeTarjeta) {
  const sugerencias = sugerenciasDePago(estado);
  const primera = sugerencias[0];
  const [elegida, setElegida] = useState(primera?.valor ?? 'otra');
  const [texto, setTexto] = useState(primera?.monto === null || primera === undefined ? '' : montoParaEditar(primera.monto));
  const [cuentaId, setCuentaId] = useState('');
  const envio = useEnvioRapido(alCerrar);
  const monto = leerMonto(texto.trim());
  const valido = monto !== null && monto > 0n ? monto : null;
  const listo = valido !== null && cuentaId !== '';
  const reparto = repartoDelPago(valido, estado.apartado);
  return (
    <HojaRapida
      titulo={`Pagar ${tarjeta.nombre}`}
      etiquetaDelMonto="¿Cuánto pagas?"
      monto={texto}
      alCambiarMonto={(valor) => {
        setTexto(valor);
        setElegida(sugerencias.find((opcion) => opcion.monto !== null && opcion.monto === leerMonto(valor.trim()))?.valor ?? 'otra');
      }}
      ayuda={ayudaDelPago(estado)}
      error={envio.error}
      enviando={envio.enviando}
      listo={listo}
      boton={valido === null ? 'Pagar' : `Pagar ${montoCorto(valido)}`}
      alCerrar={alCerrar}
      alEnviar={() => {
        if (valido === null || !listo) {
          return;
        }
        envio.enviar(pedidoDePagarTarjeta({ tarjeta, cuentaId, monto: valido }), `Listo, pagaste ${montoCorto(valido)} de ${tarjeta.nombre}`);
      }}
    >
      <GrupoDePastillas<string>
        leyenda="¿Cuánto?"
        nombre="cuanto-pagas"
        opciones={sugerencias.map((opcion) => ({ valor: opcion.valor, texto: opcion.texto }))}
        valor={elegida}
        alCambiar={(valor) => {
          setElegida(valor);
          const sugerida = sugerencias.find((opcion) => opcion.valor === valor)?.monto ?? null;
          setTexto(sugerida === null ? '' : montoParaEditar(sugerida));
        }}
      />
      <SelectorEnHoja etiqueta="¿Desde qué cuenta?" opciones={datos.cuentas} valor={cuentaId} alCambiar={setCuentaId} mostrar={nombreYDetalle} />
      {reparto === null ? null : <p className="m-0 px-1 text-[13px] leading-snug text-tenue">{reparto}</p>}
    </HojaRapida>
  );
}

export function HojaApartarTarjeta({ tarjeta, estado, datos, alCerrar, conEnlace = false }: PropiedadesDeTarjeta) {
  const falta = faltaPorApartar(estado);
  const [texto, setTexto] = useState(falta > 0n ? montoParaEditar(falta) : '');
  const [origenId, setOrigenId] = useState('');
  const envio = useEnvioRapido(alCerrar);
  const monto = leerMonto(texto.trim());
  const valido = monto !== null && monto > 0n ? monto : null;
  const errorDelSobre = errorDelOrigen(datos.sobres.find((opcion) => opcion.valor === origenId), valido);
  const listo = valido !== null && origenId !== '' && estado.pagoId !== null && errorDelSobre === undefined;
  const meta = estado.delCorte ?? estado.debes;
  return (
    <HojaRapida
      titulo={`Apartar para ${tarjeta.nombre}`}
      etiquetaDelMonto="¿Cuánto apartas?"
      monto={texto}
      alCambiarMonto={setTexto}
      ayuda={`Para completar los ${montoCorto(meta)} ${estado.delCorte === null ? 'que debes' : 'del corte'}`}
      error={envio.error}
      enviando={envio.enviando}
      listo={listo}
      boton={valido === null ? 'Apartar' : `Apartar ${montoCorto(valido)}`}
      alCerrar={alCerrar}
      alEnviar={() => {
        if (valido === null || estado.pagoId === null || !listo) {
          return;
        }
        envio.enviar(pedidoDeApartar({ origenId, pagoId: estado.pagoId, monto: valido }), `Listo, apartaste ${montoCorto(valido)} para ${tarjeta.nombre}`);
      }}
    >
      <SelectorEnHoja etiqueta="Sale de" opciones={datos.sobres} valor={origenId} alCambiar={setOrigenId} mostrar={nombreYDetalle} mensajeDeError={errorDelSobre} />
      <p className="m-0 px-1 text-[13px] leading-snug text-tenue">
        Ya tienes <b>{montoCorto(estado.apartado)}</b> apartado: se aparta solo con cada gasto que haces con {tarjeta.nombre}.
      </p>
      {conEnlace ? (
        <Enlace href={RUTAS.cuenta(tarjeta.id)} variante="simple" className="self-center text-[13px] font-semibold underline underline-offset-2">
          Ver tarjeta
        </Enlace>
      ) : null}
    </HojaRapida>
  );
}
