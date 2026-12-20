import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoEtiqueta } from '@/compartido/ui/atomos/iconos';
import { FONDO_DEL_TONO } from '@/compartido/ui/tonos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { ListaBlanca } from '@/funcionalidades/sobres/componentes/seccion';
import type { FilaDeCategoria } from '../servicios/categorias';

function Contenido({ fila }: { readonly fila: FilaDeCategoria }) {
  return (
    <>
      <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla text-lg ${fila.tono === null ? 'bg-fondo' : FONDO_DEL_TONO[fila.tono]}`}>
        {fila.icono}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="truncate text-[15px] font-semibold">{fila.nombre}</b>
        <span className="text-[13px] text-tenue">{fila.editable ? fila.gastado : `${fila.gastado} · la maneja la app`}</span>
      </span>
    </>
  );
}

export function ListaDeCategorias({ filas }: { readonly filas: readonly FilaDeCategoria[] }) {
  if (filas.every((fila) => !fila.editable)) {
    return (
      <section className="flex flex-col items-center gap-3 rounded-tarjeta border border-borde bg-superficie px-6 py-10 text-center">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo">
          <IconoEtiqueta tamano={24} />
        </span>
        <h2 className="m-0 text-[17px] font-bold">Aún no tienes categorías</h2>
        <p className="m-0 text-sm leading-relaxed text-tenue">Una categoría dice en qué se fue el dinero: súper, gasolina, salidas.</p>
        <Enlace href={RUTAS.nuevaCategoria} variante="principal" className="mt-2">
          + Crear mi primera categoría
        </Enlace>
      </section>
    );
  }
  return (
    <>
      <ListaBlanca>
        {filas.map((fila) => (
          <li key={fila.id} className="border-t border-fondo first:border-t-0">
            {fila.editable ? (
              <Enlace href={RUTAS.editarCategoria(fila.id)} variante="simple" className="flex min-h-16 items-center gap-3 px-4 py-3">
                <Contenido fila={fila} />
              </Enlace>
            ) : (
              <div className="flex min-h-16 items-center gap-3 px-4 py-3">
                <Contenido fila={fila} />
              </div>
            )}
          </li>
        ))}
      </ListaBlanca>
      <Enlace href={RUTAS.nuevaCategoria} variante="secundario">
        + Nueva categoría
      </Enlace>
    </>
  );
}
