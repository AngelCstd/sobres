import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { ListaDeCategorias } from '@/funcionalidades/categorias/componentes/lista-de-categorias';
import { filasDeCategorias, leerCategorias } from '@/funcionalidades/categorias/servicios/categorias';
import { EncabezadoConVolver } from '@/funcionalidades/cuentas/componentes/encabezado-de-cuenta';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerCategorias(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return <ErrorDeCarga titulo="No pudimos cargar tus categorías" />;
  }
  return <ListaDeCategorias filas={filasDeCategorias(lectura.datos)} />;
}

export default function PaginaDeCategorias() {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoConVolver titulo="Categorías" volverA={RUTAS.inicio} etiqueta="Volver al inicio" />
      <p className="m-0 px-1 text-[15px] leading-relaxed text-tenue">Dicen en qué se fue tu dinero. Toca una para cambiarla.</p>
      <Suspense fallback={<EsqueletoDeLista />}>
        <Contenido />
      </Suspense>
    </main>
  );
}
