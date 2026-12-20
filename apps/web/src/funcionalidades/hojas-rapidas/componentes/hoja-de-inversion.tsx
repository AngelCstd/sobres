'use client';

import { type Centavos, leerMonto, negar } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { nombreYDetalle } from '@/funcionalidades/registro/servicios/textos-del-registro';
import { errorDelOrigen } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { useEnvioRapido } from '../hooks/use-envio-rapido';
import { actualizacionDeInversion, pedidoDeInversion } from '../servicios/hojas-rapidas';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { HojaRapida } from './hoja-rapida';

type PropiedadesDeLaInversion = {
  readonly cuenta: { readonly id: string; readonly nombre: string };
  readonly saldo: Centavos;
  readonly datos: DatosRapidos;
  readonly alCerrar: () => void;
};

export function HojaDeInversion({ cuenta, saldo, datos, alCerrar }: PropiedadesDeLaInversion) {
  const [texto, setTexto] = useState('');
  const [sobreId, setSobreId] = useState('');
  const envio = useEnvioRapido(alCerrar);
  const actualizacion = actualizacionDeInversion(cuenta.nombre, saldo, leerMonto(texto.trim()));
  const opciones = datos.ahorros !== undefined && datos.ahorros.length > 0 ? datos.ahorros : datos.sobres;
  const perdida = actualizacion !== null && actualizacion.diferencia < 0n ? negar(actualizacion.diferencia) : null;
  const errorDelSobre = errorDelOrigen(
    opciones.find((opcion) => opcion.valor === sobreId),
    perdida,
  );
  const listo = actualizacion !== null && actualizacion.diferencia !== 0n && sobreId !== '' && errorDelSobre === undefined;
  return (
    <HojaRapida
      titulo={`Actualizar saldo de ${cuenta.nombre}`}
      etiquetaDelMonto={`¿Cuánto dice ${cuenta.nombre} hoy?`}
      monto={texto}
      alCambiarMonto={setTexto}
      ayuda="Hazlo una vez por periodo para ver cuánto ganas o pierdes."
      error={envio.error}
      enviando={envio.enviando}
      listo={listo}
      boton={actualizacion === null || actualizacion.diferencia === 0n ? 'Actualizar saldo' : actualizacion.gano ? `Registrar ganancia de ${montoCorto(actualizacion.diferencia)}` : `Registrar pérdida de ${montoCorto(negar(actualizacion.diferencia))}`}
      alCerrar={alCerrar}
      alEnviar={() => {
        if (actualizacion === null || !listo) {
          return;
        }
        envio.enviar(pedidoDeInversion({ cuentaId: cuenta.id, saldoReal: actualizacion.saldoReal, sobreId }), `Listo, ${cuenta.nombre} quedó al día`);
      }}
    >
      <dl className="m-0 flex flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie">
        <div className="flex items-center justify-between px-4 py-3">
          <dt className="text-sm text-tenue">En la app</dt>
          <dd className="m-0 text-[15px] font-semibold">{montoCorto(saldo)}</dd>
        </div>
        <div className="flex items-center justify-between border-t border-fondo px-4 py-3">
          <dt className="text-sm text-tenue">{actualizacion === null || actualizacion.diferencia === 0n ? 'Diferencia' : actualizacion.gano ? 'Ganaste' : 'Perdiste'}</dt>
          <dd className={`m-0 text-[15px] font-semibold ${actualizacion?.gano === true ? 'text-exito' : ''}`}>{actualizacion === null ? '—' : montoConSigno(actualizacion.diferencia)}</dd>
        </div>
      </dl>
      {actualizacion === null || actualizacion.diferencia === 0n ? null : (
        <SelectorEnHoja
          etiqueta={actualizacion.gano ? '¿A qué sobre entra la ganancia?' : '¿De qué sobre sale la pérdida?'}
          opciones={opciones}
          valor={sobreId}
          alCambiar={setSobreId}
          mostrar={nombreYDetalle}
          mensajeDeError={errorDelSobre}
        />
      )}
      {actualizacion === null ? null : <p className="m-0 px-1 text-[13px] leading-snug text-tenue">{actualizacion.texto}</p>}
    </HojaRapida>
  );
}
