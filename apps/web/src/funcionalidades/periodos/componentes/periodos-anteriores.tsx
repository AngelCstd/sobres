import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoReloj } from '@/compartido/ui/atomos/iconos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { ListaBlanca, Seccion } from '@/funcionalidades/sobres/componentes/seccion';
import type { PeriodosAnteriores } from '../servicios/periodos-anteriores';
import { MarcoDelPeriodo } from './encabezado';

export function MarcoDePeriodosAnteriores({ children }: { readonly children: React.ReactNode }) {
  return (
    <MarcoDelPeriodo titulo="Periodos anteriores" volverA={RUTAS.inicio} etiqueta="Volver al inicio">
      {children}
    </MarcoDelPeriodo>
  );
}

function AhorroAcumulado({ ahorro }: { readonly ahorro: NonNullable<PeriodosAnteriores['ahorro']> }) {
  return (
    <section aria-label="Ahorro acumulado" className="flex flex-col gap-3 rounded-tarjeta bg-tinta p-5 text-superficie">
      <span className="text-[13px] text-casilla">Ahorro acumulado</span>
      <span className="text-[34px] leading-none font-bold tracking-tight">{ahorro.total}</span>
      <div className="mt-2 flex h-24 items-end gap-2" aria-hidden="true">
        {ahorro.barras.map((barra) => (
          <div key={barra.mes} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            {barra.etiqueta === null ? null : <span className="text-[11px] font-semibold">{barra.etiqueta}</span>}
            <span className={`w-full rounded-t-sm ${barra.etiqueta === null ? 'bg-casilla opacity-40' : 'bg-superficie'}`} style={{ height: barra.alto }} />
            <span className="text-[11px] text-casilla">{barra.mes}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Barras({ barras }: { readonly barras: PeriodosAnteriores['barras'] }) {
  return (
    <Seccion titulo="Entró vs. gastaste">
      <div className="flex flex-col gap-3 rounded-tarjeta border border-borde bg-superficie p-4">
        <div className="flex h-32 items-end gap-3" aria-hidden="true">
          {barras.map((barra) => (
            <div key={barra.mes} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex h-28 w-full items-end justify-center gap-1">
                <span className="w-2.5 rounded-t-sm bg-tinta" style={{ height: barra.entro }} />
                <span className="w-2.5 rounded-t-sm bg-borde" style={{ height: barra.gastaste }} />
              </div>
              <span className="text-[12px] text-tenue">{barra.mes}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-4 text-[13px] text-tenue">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-pastilla bg-tinta" />
            Entró
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-pastilla bg-borde" />
            Gastaste
          </span>
        </div>
      </div>
    </Seccion>
  );
}

export function PeriodosAnterioresVista({ periodos }: { readonly periodos: PeriodosAnteriores }) {
  if (periodos.filas.length === 0) {
    return (
      <MarcoDePeriodosAnteriores>
        <section className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
          <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo">
            <IconoReloj tamano={26} />
          </span>
          <h1 className="m-0 text-[22px] font-bold">Aún no cierras ningún periodo</h1>
          <p className="m-0 text-[15px] leading-relaxed text-tenue">Cuando termines tu primer periodo, aquí verás cómo te fue y cómo crece tu ahorro.</p>
        </section>
      </MarcoDePeriodosAnteriores>
    );
  }
  return (
    <MarcoDePeriodosAnteriores>
      <h1 className="sr-only">Periodos anteriores</h1>
      {periodos.ahorro === null ? null : <AhorroAcumulado ahorro={periodos.ahorro} />}
      {periodos.barras.length > 1 ? <Barras barras={periodos.barras} /> : null}
      <Seccion titulo="Periodos">
        <ListaBlanca>
          {periodos.filas.map((fila) => (
            <li key={fila.id} className="border-b border-borde last:border-b-0">
              <Enlace href={fila.href} variante="fila">
                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo text-lg">
                  📅
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-semibold">{fila.nombre}</span>
                  <span className="truncate text-[13px] text-tenue">{fila.detalle}</span>
                </span>
                <span className={`text-[15px] font-semibold whitespace-nowrap ${fila.positivo ? 'text-tinta' : 'text-peligro-texto'}`}>{fila.balance}</span>
              </Enlace>
            </li>
          ))}
        </ListaBlanca>
      </Seccion>
    </MarcoDePeriodosAnteriores>
  );
}
