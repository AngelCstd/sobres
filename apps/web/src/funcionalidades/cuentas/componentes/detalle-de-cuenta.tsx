import type { ReactNode } from 'react';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoLapiz, IconoReloj } from '@/compartido/ui/atomos/iconos';
import { FilaDelHistorial } from '@/funcionalidades/historial/componentes/fila-del-historial';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { ListaBlanca, Seccion } from '@/funcionalidades/sobres/componentes/seccion';
import type { DetalleDeCuenta as Detalle } from '../servicios/detalle-de-cuenta';
import type { Tinte } from '../servicios/pantalla-de-cuentas';
import { EncabezadoConVolver } from './encabezado-de-cuenta';

const COLOR_DEL_TINTE: Readonly<Record<Tinte, string>> = { normal: '', entra: 'text-exito', debe: 'text-peligro-texto' };

function Movimientos({ detalle }: { readonly detalle: Detalle }) {
  if (detalle.dias.length === 0) {
    return (
      <section className="flex flex-col items-center gap-2.5 rounded-tarjeta border border-borde bg-superficie px-6 py-9 text-center">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo">
          <IconoReloj tamano={24} />
        </span>
        <b className="text-[17px]">Sin movimientos</b>
        <span className="text-sm leading-relaxed text-tenue">{detalle.vacio}</span>
      </section>
    );
  }
  return (
    <Seccion titulo="Movimientos">
      {detalle.dias.map((dia) => (
        <div key={dia.dia} className="flex flex-col gap-2">
          <span className="px-1 text-[13px] font-semibold text-tenue">{dia.dia}</span>
          <ListaBlanca>
            {dia.filas.map((fila) => (
              <FilaDelHistorial key={fila.id} fila={fila} />
            ))}
          </ListaBlanca>
        </div>
      ))}
    </Seccion>
  );
}

export function DetalleDeCuenta({ detalle, acciones }: { readonly detalle: Detalle; readonly acciones?: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoConVolver titulo={detalle.titulo} volverA={RUTAS.cuentas} etiqueta="Volver a tus cuentas" />
      <section aria-label={detalle.nombre} className="flex flex-col items-center gap-1.5 text-center">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo text-2xl">
          {detalle.icono}
        </span>
        <h1 className="m-0 text-[22px] font-bold tracking-tight">{detalle.nombre}</h1>
        <span className="text-sm text-tenue">{detalle.etiqueta}</span>
        <span className={`text-[40px] leading-none font-bold tracking-tight ${COLOR_DEL_TINTE[detalle.tinte]}`}>{detalle.cifra}</span>
      </section>
      {acciones}
      <div className="flex justify-center">
        <Enlace href={RUTAS.editarCuenta(detalle.id)} variante="simple" className="inline-flex h-9 items-center gap-1.5 rounded-pastilla border border-borde bg-superficie px-3 text-[13px] font-semibold">
          <IconoLapiz tamano={16} />
          Editar
        </Enlace>
      </div>
      {detalle.datos.length === 0 ? null : (
        <dl className="m-0 grid grid-cols-2 gap-2.5">
          {detalle.datos.map((dato) => (
            <div key={dato.etiqueta} className="flex flex-col gap-1 rounded-[20px] border border-borde bg-superficie px-3.5 py-3">
              <dt className="text-[13px] text-tenue">{dato.etiqueta}</dt>
              <dd className="m-0 text-xl font-bold tracking-tight">{dato.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      <Movimientos detalle={detalle} />
    </main>
  );
}
