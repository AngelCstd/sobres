import type { ReactNode } from 'react';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoSobre, IconoTarjeta } from '@/compartido/ui/atomos/iconos';
import { LeyendaDeAvance } from '@/compartido/ui/atomos/barra-de-avance';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import type { PantallaDeSobres } from '../servicios/pantalla-de-sobres';
import { EncabezadoDeSobres } from './encabezado-de-sobres';
import { FilaDeSobre } from './fila-de-sobre';
import { ListaBlanca, Seccion } from './seccion';

export const RUTA_DE_NUEVO_SOBRE = '/sobres/nuevo';

function SinSobres() {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-tarjeta border border-borde bg-superficie px-6 py-9 text-center">
      <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo">
        <IconoSobre tamano={24} />
      </span>
      <b className="text-[17px]">Aún no tienes sobres</b>
      <span className="text-sm leading-relaxed text-tenue">Un sobre es para qué apartas tu dinero: comida, internet, vacaciones.</span>
      <Enlace href={RUTA_DE_NUEVO_SOBRE} variante="principal" className="mt-2">
        + Crear mi primer sobre
      </Enlace>
    </div>
  );
}

export const TEXTO_DE_LAS_TARJETAS = 'Lo que gastas con tarjeta se aparta solo. Lo demás que debes, apártalo aquí.';

export function ListaDeSobres({ pantalla, tarjetas }: { readonly pantalla: PantallaDeSobres; readonly tarjetas?: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoDeSobres />
      {pantalla.sinSobre > 0n ? (
        <section aria-label="Por repartir" className="flex items-center gap-3 rounded-3xl bg-tinta py-4 pr-4 pl-5 text-superficie">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-[13px] text-casilla">Tienes sin sobre</span>
            <b className="text-[22px] tracking-tight">{pantalla.sinSobreTexto}</b>
          </span>
          <Enlace href={RUTAS.repartir} variante="claro">
            Repartir
          </Enlace>
        </section>
      ) : null}
      {pantalla.vacia ? (
        <SinSobres />
      ) : (
        <>
          <Seccion
            titulo="Para gastar"
            accion={
              <Enlace href={RUTA_DE_NUEVO_SOBRE} className="text-sm">
                + Nuevo
              </Enlace>
            }
          >
            <LeyendaDeAvance />
            <ListaBlanca>
              {pantalla.paraGastar.map((fila) => (
                <FilaDeSobre key={fila.id} fila={fila} />
              ))}
            </ListaBlanca>
          </Seccion>
          {pantalla.paraAhorrar.length === 0 ? null : (
            <Seccion titulo="Para ahorrar">
              <ListaBlanca>
                {pantalla.paraAhorrar.map((fila) => (
                  <FilaDeSobre key={fila.id} fila={fila} />
                ))}
              </ListaBlanca>
            </Seccion>
          )}
        </>
      )}
      {pantalla.tarjetas.length === 0 ? null : (
        <Seccion titulo="Para pagar tus tarjetas">
          <p className="m-0 px-1 text-[13px] leading-snug text-tenue">{TEXTO_DE_LAS_TARJETAS}</p>
          {tarjetas ?? (
            <ListaBlanca>
              {pantalla.tarjetas.map((tarjeta) => (
                <li key={tarjeta.id} className="flex min-h-16 items-center gap-3 border-t border-fondo px-4 py-3 first:border-t-0">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo">
                    <IconoTarjeta tamano={18} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <b className="truncate text-[15px] font-semibold">{tarjeta.nombre}</b>
                    <span className="text-[13px] text-tenue">{tarjeta.detalle}</span>
                  </span>
                  <span className="text-[15px] font-semibold whitespace-nowrap">{tarjeta.monto}</span>
                </li>
              ))}
            </ListaBlanca>
          )}
        </Seccion>
      )}
    </main>
  );
}
