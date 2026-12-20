'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { BotonRedondo } from '@/compartido/ui/atomos/boton-redondo';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { Entrada } from '@/compartido/ui/atomos/entrada';
import { IconoCerrar, IconoReloj } from '@/compartido/ui/atomos/iconos';
import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { ListaBlanca } from '@/funcionalidades/sobres/componentes/seccion';
import { usePaginas } from '../hooks/use-paginas';
import type { PaginaDelHistorial } from '../servicios/leer-historial';
import { diasDelHistorial, enlaceDelFiltro, type Filtro, hayFiltro } from '../servicios/pantalla-del-historial';
import { FILTROS } from '../servicios/textos-del-historial';
import { FilaDelHistorial } from './fila-del-historial';

const ESPERA_DE_BUSQUEDA = 350;

function Buscador({ filtro }: { readonly filtro: Filtro }) {
  const router = useRouter();
  const [texto, setTexto] = useState(filtro.buscar);

  useEffect(() => {
    if (texto.trim() === filtro.buscar.trim()) {
      return;
    }
    const espera = setTimeout(() => {
      router.replace(enlaceDelFiltro({ ...filtro, buscar: texto }));
    }, ESPERA_DE_BUSQUEDA);
    return () => {
      clearTimeout(espera);
    };
  }, [texto, filtro, router]);

  return (
    <div className="relative flex items-center">
      <Entrada
        type="search"
        aria-label="Buscar movimientos"
        placeholder="Busca por descripción o categoría"
        autoComplete="off"
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value);
        }}
        className="h-12 rounded-pastilla pr-12"
      />
      {texto === '' ? null : (
        <BotonRedondo
          etiqueta="Borrar la búsqueda"
          className="absolute right-1.5 h-9 w-9"
          onClick={() => {
            setTexto('');
          }}
        >
          <IconoCerrar tamano={16} />
        </BotonRedondo>
      )}
    </div>
  );
}

function Filtros({ filtro }: { readonly filtro: Filtro }) {
  return (
    <nav aria-label="Filtrar por tipo" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
      {FILTROS.map((opcion) => (
        <Enlace key={opcion.texto} href={enlaceDelFiltro({ ...filtro, tipo: opcion.valor })} variante="pastilla" actual={filtro.tipo === opcion.valor}>
          {opcion.texto}
        </Enlace>
      ))}
    </nav>
  );
}

function Vacio({ filtro }: { readonly filtro: Filtro }) {
  const buscado = filtro.buscar.trim();
  return (
    <section className="flex flex-col items-center gap-2.5 rounded-tarjeta border border-borde bg-superficie px-6 py-9 text-center">
      <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo">
        <IconoReloj tamano={24} />
      </span>
      {hayFiltro(filtro) ? (
        <>
          <b className="text-[17px]">{buscado === '' ? 'Nada con este filtro' : `No encontramos “${buscado}”`}</b>
          <span className="text-sm leading-relaxed text-tenue">Prueba con otra palabra o quita el filtro.</span>
          <Enlace href={RUTAS.historial} variante="secundario" className="mt-2 w-auto px-6">
            Quitar filtros
          </Enlace>
        </>
      ) : (
        <>
          <b className="text-[17px]">Aún no hay movimientos</b>
          <span className="text-sm leading-relaxed text-tenue">Cuando registres un gasto o un ingreso, aparece aquí.</span>
          <Enlace href={RUTAS.registrar} variante="principal" className="mt-2 w-auto px-6">
            Registrar algo
          </Enlace>
        </>
      )}
    </section>
  );
}

function Lista({ primera, filtro, hoy }: { readonly primera: PaginaDelHistorial; readonly filtro: Filtro; readonly hoy: string }) {
  const paginas = usePaginas(primera, filtro);
  if (paginas.filas.length === 0) {
    return <Vacio filtro={filtro} />;
  }
  return (
    <div className="flex flex-col gap-4">
      {diasDelHistorial(paginas.filas, hoy).map((dia) => (
        <section key={dia.fecha} aria-label={dia.dia} className="flex flex-col gap-2">
          <h2 className="m-0 px-1 text-[13px] font-semibold text-tenue">{dia.dia}</h2>
          <ListaBlanca>
            {dia.filas.map((fila) => (
              <FilaDelHistorial key={fila.id} fila={fila} />
            ))}
          </ListaBlanca>
        </section>
      ))}
      {paginas.error === null ? null : <Alerta>{paginas.error}</Alerta>}
      {paginas.hayMas ? (
        <Boton variante="secundario" disabled={paginas.cargando} aria-busy={paginas.cargando || undefined} onClick={paginas.cargarMas}>
          {paginas.cargando ? 'Cargando…' : 'Cargar más'}
        </Boton>
      ) : null}
    </div>
  );
}

export function MarcoDelHistorial({ children }: { readonly children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-5 pb-28">
      <header className="flex h-11 items-center justify-between">
        <h1 className="m-0 text-[28px] font-bold tracking-tight">Historial</h1>
        <BotonDePerfil />
      </header>
      {children}
    </main>
  );
}

export function Historial({ primera, filtro, hoy }: { readonly primera: PaginaDelHistorial; readonly filtro: Filtro; readonly hoy: string }) {
  return (
    <MarcoDelHistorial>
      <Buscador filtro={filtro} />
      <Filtros filtro={filtro} />
      {filtro.tipo === 'sobres' ? <p className="m-0 px-1 text-[13px] leading-snug text-tenue">Aquí ves cuándo metiste o moviste dinero entre sobres. No cambia tus cuentas.</p> : null}
      <Lista key={enlaceDelFiltro(filtro)} primera={primera} filtro={filtro} hoy={hoy} />
    </MarcoDelHistorial>
  );
}
