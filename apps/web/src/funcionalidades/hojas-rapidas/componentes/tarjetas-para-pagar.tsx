'use client';

import { useState } from 'react';
import { AreaTocable } from '@/compartido/ui/atomos/area-tocable';
import { IconoFlecha, IconoTarjeta } from '@/compartido/ui/atomos/iconos';
import type { FilaDeTarjeta } from '@/funcionalidades/sobres/servicios/pantalla-de-sobres';
import type { CuentaDelPago } from '../servicios/cuentas-de-los-pagos';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { HojaApartarTarjeta } from './hojas-de-tarjeta';

type PropiedadesDeLasTarjetas = {
  readonly filas: readonly FilaDeTarjeta[];
  readonly cuentas: Readonly<Record<string, CuentaDelPago>>;
  readonly datos: DatosRapidos;
};

export function TarjetasParaPagar({ filas, cuentas, datos }: PropiedadesDeLasTarjetas) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const cuenta = abierta === null ? undefined : cuentas[abierta];
  const estado = cuenta === undefined ? undefined : datos.tarjetas[cuenta.id];
  return (
    <>
      <ul className="m-0 flex list-none flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie p-0">
        {filas.map((fila) => (
          <li key={fila.id} className="border-t border-fondo first:border-t-0">
            <AreaTocable
              disabled={cuentas[fila.id] === undefined}
              aria-label={`Apartar para ${fila.nombre}: ${fila.monto}`}
              onClick={() => {
                setAbierta(fila.id);
              }}
              className="flex min-h-16 w-full items-center gap-3 px-4 py-3"
            >
              <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo">
                <IconoTarjeta tamano={18} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <b className="truncate text-[15px] font-semibold">{fila.nombre}</b>
                <span className="text-[13px] text-tenue">{fila.detalle}</span>
              </span>
              <span className="text-[15px] font-semibold whitespace-nowrap">{fila.monto}</span>
              <IconoFlecha tamano={16} className="text-marcador" />
            </AreaTocable>
          </li>
        ))}
      </ul>
      {cuenta === undefined || estado === undefined ? null : (
        <HojaApartarTarjeta
          tarjeta={cuenta}
          estado={estado}
          datos={datos}
          conEnlace
          alCerrar={() => {
            setAbierta(null);
          }}
        />
      )}
    </>
  );
}
