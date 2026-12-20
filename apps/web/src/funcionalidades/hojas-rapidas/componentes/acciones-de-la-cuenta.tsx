'use client';

import type { Centavos } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { montoCorto } from '@/compartido/formato/montos';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoEntreCuentas } from '@/compartido/ui/atomos/iconos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { faltaPorApartar } from '../servicios/hojas-rapidas';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { HojaDeAjuste } from './hoja-de-ajuste';
import { HojaDeInversion } from './hoja-de-inversion';
import { HojaLePague, HojaMePago } from './hojas-de-personas';
import { HojaApartarTarjeta, HojaPagarTarjeta } from './hojas-de-tarjeta';

export type CuentaConAcciones = { readonly id: string; readonly nombre: string; readonly tipo: 'efectivo' | 'tarjeta' | 'inversion' | 'persona' | 'ingreso'; readonly saldo: Centavos };

type Hoja = 'le_pague' | 'me_pago' | 'pagar' | 'apartar' | 'ajustar' | 'inversion' | null;

const CHIP = 'inline-flex h-9 items-center gap-1.5 rounded-pastilla border border-borde bg-superficie px-3 text-[13px] font-semibold';

function Persona({ cuenta, abrir }: { readonly cuenta: CuentaConAcciones; readonly abrir: (hoja: Hoja) => void }) {
  if (cuenta.saldo === 0n) {
    return (
      <Enlace href={RUTAS.registrarPrestamo} variante="secundario">
        Registrar un préstamo
      </Enlace>
    );
  }
  const leDebo = cuenta.saldo < 0n;
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Boton
        onClick={() => {
          abrir(leDebo ? 'le_pague' : 'me_pago');
        }}
      >
        {leDebo ? 'Le pagué' : 'Me pagó'}
      </Boton>
      <Enlace href={RUTAS.registrarPrestamo} variante="secundario">
        {leDebo ? 'Me prestó más' : 'Le presté más'}
      </Enlace>
    </div>
  );
}

function Tarjeta({ cuenta, datos, abrir }: { readonly cuenta: CuentaConAcciones; readonly datos: DatosRapidos; readonly abrir: (hoja: Hoja) => void }) {
  const estado = datos.tarjetas[cuenta.id];
  if (estado === undefined) {
    return null;
  }
  const falta = faltaPorApartar(estado);
  const meta = estado.delCorte ?? estado.debes;
  return (
    <div className="flex flex-col gap-2.5">
      {meta > 0n ? (
        <section aria-label="Apartado para pagar" className="flex items-center justify-between rounded-tarjeta border border-borde bg-superficie px-4 py-3">
          <span className="text-sm text-tenue">Apartado para pagar</span>
          <b className="text-[15px]">
            {montoCorto(estado.apartado)} de {montoCorto(meta)}
          </b>
        </section>
      ) : null}
      <div className="grid grid-cols-2 gap-2.5">
        {falta > 0n && estado.pagoId !== null ? (
          <Boton
            variante="secundario"
            onClick={() => {
              abrir('apartar');
            }}
          >
            Apartar {montoCorto(falta)}
          </Boton>
        ) : null}
        {estado.debes > 0n ? (
          <Boton
            onClick={() => {
              abrir('pagar');
            }}
          >
            Pagar tarjeta
          </Boton>
        ) : null}
      </div>
      <div className="flex justify-center">
        <Boton
          variante="chip"
          tamano="mini"
          onClick={() => {
            abrir('ajustar');
          }}
        >
          Ajustar saldo
        </Boton>
      </div>
    </div>
  );
}

function Efectivo({ abrir }: { readonly abrir: (hoja: Hoja) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Enlace href={RUTAS.pasarEntreCuentas} variante="simple" className={CHIP}>
        <IconoEntreCuentas tamano={16} />
        Pasar a otra cuenta
      </Enlace>
      <Boton
        variante="chip"
        tamano="mini"
        onClick={() => {
          abrir('ajustar');
        }}
      >
        Ajustar saldo
      </Boton>
    </div>
  );
}

function Inversion({ abrir }: { readonly abrir: (hoja: Hoja) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Boton
        variante="principal"
        onClick={() => {
          abrir('inversion');
        }}
      >
        Actualizar saldo
      </Boton>
      <Enlace href={RUTAS.pasarEntreCuentas} variante="simple" className={CHIP}>
        <IconoEntreCuentas tamano={16} />
        Pasar dinero
      </Enlace>
    </div>
  );
}

export function AccionesDeLaCuenta({ cuenta, datos }: { readonly cuenta: CuentaConAcciones; readonly datos: DatosRapidos | null }) {
  const [hoja, setHoja] = useState<Hoja>(null);
  if (datos === null || cuenta.tipo === 'ingreso') {
    return null;
  }
  const cerrar = () => {
    setHoja(null);
  };
  const persona = { id: cuenta.id, nombre: cuenta.nombre };
  const estado = datos.tarjetas[cuenta.id];
  return (
    <>
      {cuenta.tipo === 'persona' ? <Persona cuenta={cuenta} abrir={setHoja} /> : null}
      {cuenta.tipo === 'tarjeta' ? <Tarjeta cuenta={cuenta} datos={datos} abrir={setHoja} /> : null}
      {cuenta.tipo === 'efectivo' ? <Efectivo abrir={setHoja} /> : null}
      {cuenta.tipo === 'inversion' ? <Inversion abrir={setHoja} /> : null}
      {hoja === 'inversion' && cuenta.tipo === 'inversion' ? <HojaDeInversion cuenta={persona} saldo={cuenta.saldo} datos={datos} alCerrar={cerrar} /> : null}
      {hoja === 'le_pague' ? <HojaLePague persona={persona} saldo={cuenta.saldo} datos={datos} alCerrar={cerrar} /> : null}
      {hoja === 'me_pago' ? <HojaMePago persona={persona} saldo={cuenta.saldo} datos={datos} alCerrar={cerrar} /> : null}
      {hoja === 'pagar' && estado !== undefined ? <HojaPagarTarjeta tarjeta={persona} estado={estado} datos={datos} alCerrar={cerrar} /> : null}
      {hoja === 'apartar' && estado !== undefined ? <HojaApartarTarjeta tarjeta={persona} estado={estado} datos={datos} alCerrar={cerrar} /> : null}
      {hoja === 'ajustar' && (cuenta.tipo === 'efectivo' || cuenta.tipo === 'tarjeta') ? (
        <HojaDeAjuste cuenta={{ id: cuenta.id, nombre: cuenta.nombre, tipo: cuenta.tipo, saldo: cuenta.saldo }} datos={datos} alCerrar={cerrar} />
      ) : null}
    </>
  );
}

