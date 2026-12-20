import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoCheck, IconoFlecha } from '@/compartido/ui/atomos/iconos';
import { FilaDelHistorial } from '@/funcionalidades/historial/componentes/fila-del-historial';
import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import type { MovimientoDelInicio, PantallaDelInicio } from '../servicios/pantalla-del-inicio';
import { BloqueDeAvisos } from './bloque-de-avisos';
import { TarjetaDeCierre } from './tarjeta-de-cierre';

function FilaDeMovimiento({ movimiento }: { readonly movimiento: MovimientoDelInicio }) {
  return (
    <FilaDelHistorial
      fila={{
        id: movimiento.id,
        href: RUTAS.movimiento(movimiento.id),
        icono: movimiento.icono ?? (movimiento.entra ? '💼' : '·'),
        tono: movimiento.tono ?? (movimiento.entra ? 'salvia' : null),
        titulo: movimiento.descripcion,
        detalle: movimiento.detalle,
        monto: movimiento.monto,
        entra: movimiento.entra,
        deshecha: false,
      }}
    />
  );
}

function UltimosMovimientos({ movimientos }: { readonly movimientos: readonly MovimientoDelInicio[] }) {
  return (
    <section aria-labelledby="titulo-de-movimientos" className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between px-1">
        <h2 id="titulo-de-movimientos" className="m-0 text-[17px] font-bold">
          Últimos movimientos
        </h2>
        {movimientos.length > 0 ? (
          <Enlace href={RUTAS.historial} className="text-sm">
            Ver todos
          </Enlace>
        ) : null}
      </div>
      {movimientos.length > 0 ? (
        <ul className="m-0 list-none overflow-hidden rounded-tarjeta border border-borde bg-superficie p-0">
          {movimientos.map((movimiento) => (
            <FilaDeMovimiento key={movimiento.id} movimiento={movimiento} />
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-tarjeta border border-borde bg-superficie px-6 py-8 text-center">
          <p className="m-0 text-[17px] font-bold">Aún no hay movimientos</p>
          <p className="m-0 text-sm leading-relaxed text-tenue">Toca el botón + de abajo para registrar tu primer gasto o ingreso.</p>
        </div>
      )}
    </section>
  );
}

function TodoEnOrden() {
  return (
    <section aria-label="Estado" className="flex items-center gap-3 rounded-3xl border border-borde bg-superficie px-4 py-3.5">
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pastilla bg-tono-salvia text-exito">
        <IconoCheck tamano={18} strokeWidth={2.4} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-semibold">Todo en orden</span>
        <span className="text-[13px] leading-snug text-tenue">Tu dinero tiene sobre y no hay pendientes.</span>
      </span>
    </section>
  );
}

function Pendientes({ pantalla }: { readonly pantalla: PantallaDelInicio }) {
  if (pantalla.cierre !== null) {
    return <TarjetaDeCierre cierre={pantalla.cierre} />;
  }
  return pantalla.avisos.length > 0 ? <BloqueDeAvisos avisos={pantalla.avisos} cuentas={pantalla.cuentasParaCobrar} /> : <TodoEnOrden />;
}

export function PastillaDelPeriodo({ nombre, resto }: { readonly nombre: string; readonly resto: string }) {
  return (
    <Enlace
      href={RUTAS.detalleDelPeriodo}
      variante="simple"
      aria-label={`Ver detalle del periodo ${nombre}, ${resto}`}
      className="flex h-10 min-w-0 items-center gap-2 rounded-pastilla border border-borde bg-superficie px-3.5 text-sm font-semibold"
    >
      <span className="truncate">{nombre}</span>
      <span className="font-normal whitespace-nowrap text-tenue">· {resto}</span>
      <IconoFlecha tamano={16} className="shrink-0 text-marcador" />
    </Enlace>
  );
}

function Cifra({ monto }: { readonly monto: string }) {
  const negativo = monto.startsWith('-');
  const sinSigno = monto.replace(/^-?\$/, '');
  return (
    <p className="m-0 text-[52px] leading-none font-bold tracking-tight">
      {negativo ? '−' : ''}
      <small className="mr-0.5 align-top text-[0.5em] font-semibold opacity-60">$</small>
      {sinSigno}
    </p>
  );
}

export function Inicio({ pantalla }: { readonly pantalla: PantallaDelInicio }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <header className="flex min-h-11 items-center justify-between gap-3">
        <PastillaDelPeriodo nombre={pantalla.periodo.nombre} resto={pantalla.periodo.resto} />
        <BotonDePerfil />
      </header>
      <section aria-labelledby="titulo-de-tienes" className="flex flex-col gap-2 px-1 pt-1">
        <h1 id="titulo-de-tienes" className="m-0 text-sm font-normal text-tenue">
          Tienes
        </h1>
        <Cifra monto={pantalla.tienes} />
        <p className="m-0 text-sm text-tenue">
          Efectivo y débito <b className="text-tinta">{pantalla.efectivoYDebito}</b>
          {pantalla.deudaDeTarjetas === null ? null : (
            <>
              {' · Tarjetas '}
              <b className="text-tinta">{pantalla.deudaDeTarjetas}</b>
            </>
          )}
        </p>
        {pantalla.enCuentasOcultas === null ? null : <p className="m-0 text-[13px] text-marcador">{pantalla.enCuentasOcultas}</p>}
      </section>
      <Pendientes pantalla={pantalla} />
      <UltimosMovimientos movimientos={pantalla.movimientos} />
    </main>
  );
}
