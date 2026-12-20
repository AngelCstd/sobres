'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAlerta, IconoLapiz } from '@/compartido/ui/atomos/iconos';
import { useGuardado } from '@/compartido/ui/hooks/use-guardado';
import { HojaDeConfirmacion } from '@/compartido/ui/moleculas/hoja-de-confirmacion';
import { FONDO_DEL_TONO } from '@/compartido/ui/tonos';
import { EncabezadoConVolver } from '@/funcionalidades/cuentas/componentes/encabezado-de-cuenta';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { useAccionesDelRegistro } from '@/funcionalidades/registro/hooks/acciones-del-registro';
import { ListaBlanca, Seccion } from '@/funcionalidades/sobres/componentes/seccion';
import { avisoDeDeshecho, type DetalleDeSobres, type DetalleDelMovimiento as Detalle, type ParteDelMovimiento } from '../servicios/detalle-del-movimiento';
import { useAccionesDelHistorial } from '../hooks/acciones-del-historial';
import { FilaDelHistorial } from './fila-del-historial';

function filaDeParte(parte: ParteDelMovimiento) {
  return {
    id: parte.clave,
    href: null,
    icono: parte.icono,
    tono: parte.tono,
    titulo: parte.titulo,
    detalle: parte.detalle,
    monto: parte.monto,
    entra: false,
    deshecha: false,
  };
}

function Cabeza({
  icono,
  fondo,
  cifra,
  entra,
  titulo,
  etiqueta,
  tachado,
}: {
  readonly icono: string;
  readonly fondo: string;
  readonly cifra: string;
  readonly entra: boolean;
  readonly titulo: string;
  readonly etiqueta: string;
  readonly tachado: boolean;
}) {
  return (
    <section aria-label="Resumen del movimiento" className="flex flex-col items-center gap-1.5 text-center">
      <span aria-hidden="true" className={`flex h-14 w-14 items-center justify-center rounded-pastilla text-2xl ${fondo}`}>
        {icono}
      </span>
      <span className={`text-[40px] leading-none font-bold tracking-tight ${entra ? 'text-exito' : ''} ${tachado ? 'line-through opacity-60' : ''}`}>{cifra}</span>
      <h1 className="m-0 text-[17px] font-bold">{titulo}</h1>
      <span className="text-sm text-tenue">{etiqueta}</span>
    </section>
  );
}

function AvisoDeDeshecho({ texto, resto }: { readonly texto: string | null; readonly resto: string }) {
  return texto === null ? null : (
    <p role="status" className="m-0 flex items-start gap-2.5 rounded-tarjeta bg-peligro-suave px-4 py-3 text-sm leading-snug text-peligro-texto">
      <IconoAlerta tamano={18} />
      <span>
        <b>{texto}</b> {resto}
      </span>
    </p>
  );
}

function Avisos({ detalle }: { readonly detalle: Detalle }) {
  return (
    <>
      <AvisoDeDeshecho texto={avisoDeDeshecho(detalle.deshecha, detalle.deshechaEn)} resto="Ya no cuenta en tus cuentas ni en tus sobres." />
      {detalle.corregidaPorId === null ? null : (
        <p className="m-0 flex flex-wrap items-center justify-between gap-2 rounded-tarjeta border border-borde bg-superficie px-4 py-3 text-sm">
          <span>Corregiste este movimiento.</span>
          <Enlace href={RUTAS.movimiento(detalle.corregidaPorId)}>Ver cómo quedó</Enlace>
        </p>
      )}
      {detalle.corrigeId === null ? null : (
        <p className="m-0 flex flex-wrap items-center justify-between gap-2 rounded-tarjeta border border-borde bg-superficie px-4 py-3 text-sm">
          <span>Este movimiento corrige a otro.</span>
          <Enlace href={RUTAS.movimiento(detalle.corrigeId)}>Ver el original</Enlace>
        </p>
      )}
    </>
  );
}

type ResultadoDeDeshacer = { readonly tipo: 'listo' } | { readonly tipo: 'error'; readonly mensaje: string };

function Deshacer({ hacer, children }: { readonly hacer: () => Promise<ResultadoDeDeshacer>; readonly children: React.ReactNode }) {
  const router = useRouter();
  const guardado = useGuardado();
  const [preguntando, setPreguntando] = useState(false);
  return (
    <>
      <Boton
        variante="secundario"
        className="gap-2 text-peligro-texto"
        onClick={() => {
          guardado.limpiar();
          setPreguntando(true);
        }}
      >
        Deshacer movimiento
      </Boton>
      {preguntando ? (
        <HojaDeConfirmacion
          titulo="¿Deshacer este movimiento?"
          confirmar="Sí, deshacer"
          ocupado={guardado.ocupado}
          error={guardado.error}
          alCerrar={() => {
            setPreguntando(false);
          }}
          alConfirmar={() => {
            void guardado.guardar(hacer).then((resultado) => {
              if (resultado?.tipo === 'listo') {
                setPreguntando(false);
                router.refresh();
              }
            });
          }}
        >
          {children}
        </HojaDeConfirmacion>
      ) : null}
    </>
  );
}

function DeshacerTransaccion({ detalle }: { readonly detalle: Detalle }) {
  const { deshacer } = useAccionesDelRegistro();
  return (
    <Deshacer hacer={() => deshacer(detalle.id)}>
      Regresamos el dinero a tus cuentas y a tus sobres como estaba antes de <b>{detalle.titulo}</b>. Lo vas a seguir viendo en tu historial, tachado.
    </Deshacer>
  );
}

function DeshacerSobres({ detalle }: { readonly detalle: DetalleDeSobres }) {
  const { deshacerSobres } = useAccionesDelHistorial();
  if (deshacerSobres === undefined) {
    return null;
  }
  return <Deshacer hacer={() => deshacerSobres(detalle.id)}>Regresamos el dinero a los sobres como estaba antes. Lo vas a seguir viendo en tu historial, tachado.</Deshacer>;
}

export function DetalleDelMovimiento({ detalle }: { readonly detalle: Detalle }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoConVolver titulo="Movimiento" volverA={RUTAS.historial} etiqueta="Volver al historial" />
      <Avisos detalle={detalle} />
      <Cabeza
        icono={detalle.icono}
        fondo={detalle.tono === null ? 'bg-fondo' : FONDO_DEL_TONO[detalle.tono]}
        cifra={detalle.cifra}
        entra={detalle.entra}
        titulo={detalle.titulo}
        etiqueta={detalle.etiqueta}
        tachado={detalle.deshecha}
      />
      {detalle.datos.length === 0 ? null : (
        <dl className="m-0 flex flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie">
          {detalle.datos.map((dato) => (
            <div key={dato.etiqueta} className="flex min-h-13 items-center justify-between gap-3 border-t border-fondo px-4 py-3 first:border-t-0">
              <dt className="text-sm">{dato.etiqueta}</dt>
              <dd className="m-0 text-[15px] font-medium">{dato.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {detalle.aclaracion === null ? null : <p className="m-0 px-1 text-[13px] text-tenue">{detalle.aclaracion}</p>}
      {detalle.partes.length === 0 ? null : (
        <Seccion titulo="Partes">
          <ListaBlanca>
            {detalle.partes.map((parte) => (
              <FilaDelHistorial key={parte.clave} fila={filaDeParte(parte)} />
            ))}
          </ListaBlanca>
        </Seccion>
      )}
      {detalle.notas === null ? null : (
        <Seccion titulo="Notas">
          <p className="m-0 rounded-tarjeta border border-borde bg-superficie px-4 py-3.5 text-[15px] text-tenue">{detalle.notas}</p>
        </Seccion>
      )}
      {detalle.sePuedeCorregir ? (
        <div className="flex">
          <Enlace
            href={RUTAS.corregirMovimiento(detalle.id)}
            variante="simple"
            className="inline-flex h-9 items-center gap-1.5 rounded-pastilla border border-borde bg-superficie px-3 text-[13px] font-semibold"
          >
            <IconoLapiz tamano={16} />
            Editar
          </Enlace>
        </div>
      ) : null}
      {detalle.sePuedeDeshacer ? <DeshacerTransaccion detalle={detalle} /> : null}
      {!detalle.deshecha && !detalle.sePuedeDeshacer && detalle.corregidaPorId === null ? (
        <p className="m-0 px-1 text-[13px] text-tenue">Este movimiento es de un periodo cerrado: ya no se puede cambiar.</p>
      ) : null}
    </main>
  );
}

export function DetalleDeSobresVista({ detalle }: { readonly detalle: DetalleDeSobres }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoConVolver titulo="Movimiento" volverA={RUTAS.historial} etiqueta="Volver al historial" />
      <AvisoDeDeshecho texto={detalle.avisoDeDeshecho} resto="Los sobres quedaron como antes." />
      <Cabeza icono="🔀" fondo="bg-fondo" cifra={detalle.cifra} entra={false} titulo={detalle.titulo} etiqueta={detalle.etiqueta} tachado={detalle.deshecha} />
      <p className="m-0 px-1 text-[13px] text-tenue">Mover entre sobres no cambia tus cuentas.</p>
      <Seccion titulo="Sobres">
        <ListaBlanca>
          {detalle.lineas.map((linea) => (
            <FilaDelHistorial key={linea.clave} fila={filaDeParte(linea)} />
          ))}
        </ListaBlanca>
      </Seccion>
      {detalle.sePuedeDeshacer ? <DeshacerSobres detalle={detalle} /> : null}
    </main>
  );
}
