'use client';

import type { Centavos } from '@presupuestos/dominio/dinero';
import { BarraDeAvance, LeyendaDeAvance } from '@/compartido/ui/atomos/barra-de-avance';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAtras, IconoEntreCuentas, IconoLapiz, IconoMas, IconoSobre } from '@/compartido/ui/atomos/iconos';
import { montoCorto } from '@/compartido/formato/montos';
import { FilaDelHistorial } from '@/funcionalidades/historial/componentes/fila-del-historial';
import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { useHojaDeSobre } from '../hooks/use-hoja-de-sobre';
import type { DetalleDelSobre } from '../servicios/detalle-del-sobre';
import type { OpcionDeSobre } from '../servicios/opciones-de-sobres';
import { HojaDeAgregar } from './hoja-de-agregar';
import { HojaDeMover } from './hoja-de-mover';
import { ListaBlanca, Seccion } from './seccion';

type PropiedadesDelDetalle = { readonly detalle: DetalleDelSobre; readonly opciones: readonly OpcionDeSobre[]; readonly sinSobre: Centavos };

function Movimientos({ detalle }: { readonly detalle: DetalleDelSobre }) {
  if (detalle.dias.length === 0) {
    return null;
  }
  return (
    <Seccion titulo="Movimientos">
      {detalle.dias.map((dia) => (
        <div key={dia.dia} className="flex flex-col gap-2">
          <span className="px-1 text-[13px] font-semibold text-tenue">{dia.dia}</span>
          <ListaBlanca>
            {dia.filas.map((fila) => (
              <FilaDelHistorial key={fila.id} fila={{ ...fila, icono: detalle.icono, deshecha: false }} />
            ))}
          </ListaBlanca>
        </div>
      ))}
    </Seccion>
  );
}

export function DetalleDeSobre({ detalle, opciones, sinSobre }: PropiedadesDelDetalle) {
  const { hoja, abrir, terminar } = useHojaDeSobre();
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <header className="flex h-11 items-center gap-3">
        <Enlace href={RUTAS.sobres} variante="simple" aria-label="Volver a tus sobres" className="flex h-11 w-11 items-center justify-center rounded-pastilla border border-borde bg-superficie">
          <IconoAtras tamano={20} />
        </Enlace>
        <span className="flex-1 text-center text-[15px] font-semibold">Sobre</span>
        <BotonDePerfil />
      </header>
      <section className="flex flex-col items-center gap-1.5 text-center">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo text-2xl">
          {detalle.icono}
        </span>
        <h1 className="m-0 text-[28px] font-bold tracking-tight">{detalle.nombre}</h1>
        <span className="text-sm text-tenue">
          {detalle.subtitulo} <b className="text-tinta">{detalle.meta}</b>
          {detalle.tipo === 'ahorro' ? ' cada periodo' : ''}
        </span>
        {detalle.descripcion === undefined || detalle.descripcion === null ? null : <p className="m-0 max-w-full px-4 text-center text-sm leading-snug break-words whitespace-pre-line text-tenue">{detalle.descripcion}</p>}
      </section>
      <div className="flex flex-wrap justify-center gap-2">
        <Boton variante="chip" tamano="mini" className="w-auto" onClick={() => { abrir('agregar'); }}>
          <IconoMas tamano={16} />
          Agregar dinero
        </Boton>
        <Boton variante="chip" tamano="mini" className="w-auto" onClick={() => { abrir('mover'); }}>
          <IconoEntreCuentas tamano={16} />
          Mover
        </Boton>
        <Enlace href={`${RUTAS.sobre(detalle.id)}/editar`} variante="simple" className="inline-flex h-9 items-center gap-1.5 rounded-pastilla border border-borde bg-superficie px-3 text-[13px] font-semibold">
          <IconoLapiz tamano={16} />
          Editar
        </Enlace>
      </div>
      {detalle.vacio ? (
        <div className="flex flex-col items-center gap-2.5 rounded-tarjeta border border-borde bg-superficie px-6 py-9 text-center">
          <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo">
            <IconoSobre tamano={24} />
          </span>
          <b className="text-[17px]">Este sobre está vacío</b>
          <span className="text-sm leading-relaxed text-tenue">Aún no le metes dinero este periodo. Agrégale para poder gastar de aquí.</span>
          <Boton className="mt-2" onClick={() => { abrir('agregar'); }}>
            {detalle.falta > 0n ? `Agregar ${montoCorto(detalle.falta)}` : 'Agregar dinero'}
          </Boton>
        </div>
      ) : (
        <>
          <section aria-label="Cómo va" className="flex flex-col gap-3 rounded-tarjeta border border-borde bg-superficie p-5">
            <span className="flex flex-col gap-1">
              <span className="text-sm text-tenue">{detalle.principal.etiqueta}</span>
              <span className="text-[40px] leading-none font-bold tracking-tight">{detalle.principal.cifra}</span>
            </span>
            {detalle.principal.barra === null ? null : (
              <>
                <BarraDeAvance metiste={detalle.principal.barra.metiste} gastaste={detalle.principal.barra.gastaste} />
                <LeyendaDeAvance />
              </>
            )}
          </section>
          <dl className="m-0 grid grid-cols-2 gap-2.5">
            {detalle.datos.map((dato) => (
              <div key={dato.etiqueta} className="flex flex-col gap-1 rounded-[20px] border border-borde bg-superficie px-3.5 py-3">
                <dt className="text-[13px] text-tenue">{dato.etiqueta}</dt>
                <dd className={`m-0 text-xl font-bold tracking-tight ${dato.bien === true ? 'text-exito' : ''}`}>{dato.valor}</dd>
              </div>
            ))}
          </dl>
          <Movimientos detalle={detalle} />
        </>
      )}
      {hoja === 'agregar' ? <HojaDeAgregar sobreId={detalle.id} nombre={detalle.nombre} falta={detalle.falta} sinSobre={sinSobre} alTerminar={terminar} /> : null}
      {hoja === 'mover' ? <HojaDeMover opciones={opciones} destinoInicial={detalle.id} alTerminar={terminar} /> : null}
    </main>
  );
}
