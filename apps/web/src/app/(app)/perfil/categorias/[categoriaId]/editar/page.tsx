import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { FormularioDeCategoria } from '@/funcionalidades/categorias/componentes/formulario-de-categoria';
import { leerCategoria } from '@/funcionalidades/categorias/servicios/categorias';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido({ categoriaId }: { readonly categoriaId: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerCategoria(clienteDeLaApi(sesion.token), categoriaId);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return <ErrorDeCarga titulo="No pudimos cargar esta categoría" />;
  }
  const { id, nombre, color, icono } = lectura.datos;
  return <FormularioDeCategoria categoria={{ id, nombre, color, icono }} />;
}

export default async function PaginaDeEditarCategoria({ params }: { readonly params: Promise<{ readonly categoriaId: string }> }) {
  const { categoriaId } = await params;
  return (
    <MarcoDeCaptura titulo="Editar categoría">
      <Suspense fallback={<EsqueletoDeLista filas={2} />}>
        <Contenido categoriaId={decodeURIComponent(categoriaId)} />
      </Suspense>
    </MarcoDeCaptura>
  );
}
