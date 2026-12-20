import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoLapiz } from '@/compartido/ui/atomos/iconos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { ListaBlanca, Seccion } from '@/funcionalidades/sobres/componentes/seccion';
import type { DetalleDelPeriodo } from '../servicios/detalle-del-periodo';
import { rutaDeEditarPeriodo } from '../servicios/editar-periodo';
import { Cifras, FilaDeSobre, MarcoDelPeriodo } from './encabezado';

export function DetalleDelPeriodoVista({ detalle, volverA = RUTAS.inicio }: { readonly detalle: DetalleDelPeriodo; readonly volverA?: string }) {
  return (
    <MarcoDelPeriodo titulo="Detalle del periodo" volverA={volverA} etiqueta="Volver">
      <section className="flex flex-col gap-1">
        <h1 className="m-0 text-[28px] font-bold tracking-tight">{detalle.nombre}</h1>
        <span className="text-sm text-tenue">{detalle.fechas}</span>
      </section>
      <Cifras
        cifras={[
          { etiqueta: 'Entró', valor: detalle.entro },
          { etiqueta: 'Gastaste', valor: detalle.gastaste },
        ]}
      />
      <Seccion titulo="En qué se fue">
        {detalle.filas.length === 0 ? (
          <p className="m-0 rounded-tarjeta border border-borde bg-superficie p-4 text-[15px] text-tenue">Aún no gastas nada en este periodo.</p>
        ) : (
          <ListaBlanca>
            {detalle.filas.map((fila) => (
              <FilaDeSobre key={fila.id} fila={fila} />
            ))}
          </ListaBlanca>
        )}
      </Seccion>
      <div className="flex">
        <Enlace href={rutaDeEditarPeriodo(detalle.id)} variante="simple" className="inline-flex h-9 items-center gap-1.5 rounded-pastilla border border-borde bg-superficie px-3 text-[13px] font-semibold">
          <IconoLapiz tamano={16} />
          {detalle.abierto ? 'Editar fechas o nombre' : 'Editar nombre'}
        </Enlace>
      </div>
    </MarcoDelPeriodo>
  );
}
