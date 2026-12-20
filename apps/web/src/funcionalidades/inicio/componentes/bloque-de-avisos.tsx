'use client';

import { type ReactNode, useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAlerta, IconoBilletera, IconoPersona, IconoSobre, IconoTarjeta } from '@/compartido/ui/atomos/iconos';
import type { AvisoDelInicio, IconoDeAviso, OpcionDeCuenta } from '../servicios/pantalla-del-inicio';
import { HojaDeCobro } from './hoja-de-cobro';

export const AVISOS_A_LA_VISTA = 3;

const ICONOS: Readonly<Record<IconoDeAviso, ReactNode>> = {
  repartir: <IconoBilletera tamano={18} />,
  alerta: <IconoAlerta tamano={18} />,
  tarjeta: <IconoTarjeta tamano={18} />,
  sobre: <IconoSobre tamano={18} />,
  persona: <IconoPersona tamano={18} />,
};

function AccionDelAviso({ aviso, cuentas }: { readonly aviso: AvisoDelInicio; readonly cuentas: readonly OpcionDeCuenta[] }) {
  const [abierta, setAbierta] = useState(false);
  if (aviso.cobro === undefined || cuentas.length === 0) {
    return (
      <Enlace href={aviso.ruta} variante="accion" aria-label={`${aviso.accion}: ${aviso.titulo}`}>
        {aviso.accion}
      </Enlace>
    );
  }
  return (
    <>
      <Boton
        variante="chip"
        tamano="mini"
        className="w-auto border-0"
        aria-label={`${aviso.accion}: ${aviso.titulo}`}
        onClick={() => {
          setAbierta(true);
        }}
      >
        {aviso.accion}
      </Boton>
      {abierta ? (
        <HojaDeCobro
          cobro={aviso.cobro}
          cuentas={cuentas}
          alCerrar={() => {
            setAbierta(false);
          }}
        />
      ) : null}
    </>
  );
}

function FilaDeAviso({ aviso, cuentas }: { readonly aviso: AvisoDelInicio; readonly cuentas: readonly OpcionDeCuenta[] }) {
  return (
    <li className="flex items-center gap-3 border-t border-tenue/40 px-1 py-3 first:border-t-0">
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pastilla ${aviso.urgente ? 'bg-peligro text-superficie' : 'bg-superficie text-tinta'}`}
      >
        {ICONOS[aviso.icono]}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`text-[15px] leading-snug font-semibold ${aviso.urgente ? 'text-peligro-suave' : ''}`}>{aviso.titulo}</span>
        <span className="text-[13px] leading-snug text-casilla">{aviso.detalle}</span>
      </span>
      <AccionDelAviso aviso={aviso} cuentas={cuentas} />
    </li>
  );
}

export function BloqueDeAvisos({ avisos, cuentas = [] }: { readonly avisos: readonly AvisoDelInicio[]; readonly cuentas?: readonly OpcionDeCuenta[] }) {
  const [expandido, setExpandido] = useState(false);
  const ocultos = avisos.length - AVISOS_A_LA_VISTA;
  const visibles = expandido ? avisos : avisos.slice(0, AVISOS_A_LA_VISTA);
  return (
    <section aria-labelledby="titulo-de-avisos" className="flex flex-col rounded-tarjeta bg-tinta px-4 pt-[18px] pb-2 text-superficie">
      <h2 id="titulo-de-avisos" className="m-0 flex items-center gap-2 px-1 pb-1.5 text-[15px] font-bold">
        Avisos
        <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-pastilla bg-superficie px-[7px] text-xs font-bold text-tinta">
          {avisos.length}
        </span>
      </h2>
      <ul className="m-0 flex list-none flex-col p-0">
        {visibles.map((aviso) => (
          <FilaDeAviso key={aviso.id} aviso={aviso} cuentas={cuentas} />
        ))}
      </ul>
      {ocultos > 0 ? (
        <Boton
          variante="en-oscuro"
          tamano="mediano"
          aria-expanded={expandido}
          className="w-full border-t border-tenue/40"
          onClick={() => {
            setExpandido(!expandido);
          }}
        >
          {expandido ? 'Ver menos' : `Ver ${String(ocultos)} más`}
        </Boton>
      ) : null}
    </section>
  );
}
