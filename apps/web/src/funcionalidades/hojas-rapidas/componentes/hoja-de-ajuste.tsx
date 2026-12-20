'use client';

import { type Centavos, leerMonto, negar } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { montoConSigno, montoCorto } from '@/compartido/formato/montos';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { nombreYDetalle } from '@/funcionalidades/registro/servicios/textos-del-registro';
import { errorDelOrigen } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { useEnvioRapido } from '../hooks/use-envio-rapido';
import { ajusteDelSaldo, pedidoDeAjuste } from '../servicios/hojas-rapidas';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { HojaRapida } from './hoja-rapida';

type PropiedadesDelAjuste = {
  readonly cuenta: { readonly id: string; readonly nombre: string; readonly tipo: 'efectivo' | 'tarjeta'; readonly saldo: Centavos };
  readonly datos: DatosRapidos;
  readonly alCerrar: () => void;
};

export function HojaDeAjuste({ cuenta, datos, alCerrar }: PropiedadesDelAjuste) {
  const [texto, setTexto] = useState('');
  const [sobreId, setSobreId] = useState('');
  const envio = useEnvioRapido(alCerrar);
  const esTarjeta = cuenta.tipo === 'tarjeta';
  const enLaApp = esTarjeta ? negar(cuenta.saldo) : cuenta.saldo;
  const ajuste = ajusteDelSaldo(cuenta.tipo, cuenta.saldo, leerMonto(texto.trim()));
  const falta = ajuste?.falta === true ? negar(ajuste.diferencia) : null;
  const errorDelSobre = errorDelOrigen(datos.sobres.find((opcion) => opcion.valor === sobreId), falta);
  const listo = ajuste !== null && ajuste.diferencia !== 0n && errorDelSobre === undefined;
  return (
    <HojaRapida
      titulo={`Ajustar saldo de ${cuenta.nombre}`}
      etiquetaDelMonto={esTarjeta ? '¿Cuánto debes en realidad?' : '¿Cuánto tienes en realidad?'}
      monto={texto}
      alCambiarMonto={setTexto}
      ayuda="Para cuando la app no cuadra con tu banco porque algo no se registró."
      error={envio.error}
      enviando={envio.enviando}
      listo={listo}
      boton={ajuste === null ? 'Ajustar' : `Ajustar a ${montoCorto(esTarjeta ? negar(ajuste.saldoReal) : ajuste.saldoReal)}`}
      alCerrar={alCerrar}
      alEnviar={() => {
        if (ajuste === null || !listo) {
          return;
        }
        envio.enviar(pedidoDeAjuste({ cuentaId: cuenta.id, saldoReal: ajuste.saldoReal, sobreId: falta === null || sobreId === '' ? null : sobreId }), `Listo, ajustaste ${cuenta.nombre}`);
      }}
    >
      <dl className="m-0 flex flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie">
        <div className="flex items-center justify-between px-4 py-3">
          <dt className="text-sm text-tenue">En la app</dt>
          <dd className="m-0 text-[15px] font-semibold">{montoCorto(enLaApp)}</dd>
        </div>
        <div className="flex items-center justify-between border-t border-fondo px-4 py-3">
          <dt className="text-sm text-tenue">Diferencia</dt>
          <dd className="m-0 text-[15px] font-semibold">{ajuste === null ? '—' : montoConSigno(ajuste.diferencia)}</dd>
        </div>
      </dl>
      {falta === null ? null : (
        <SelectorEnHoja
          etiqueta={`¿De qué sobre salen los ${montoCorto(falta)}?`}
          opciones={datos.sobres}
          valor={sobreId}
          alCambiar={setSobreId}
          mostrar={nombreYDetalle}
          opcional
          ayuda="Si no eliges, sale de Por repartir."
          mensajeDeError={errorDelSobre}
        />
      )}
      {ajuste === null ? null : <p className="m-0 px-1 text-[13px] leading-snug text-tenue">{ajuste.texto}</p>}
    </HojaRapida>
  );
}
