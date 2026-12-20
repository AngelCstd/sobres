import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { EditarSobre } from '@/funcionalidades/sobres/componentes/formularios-de-sobre';
import { montoParaEditar } from '@/funcionalidades/sobres/servicios/guardar-sobres';
import { leerSobre } from '@/funcionalidades/sobres/servicios/leer-sobres';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido({ sobreId }: { readonly sobreId: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerSobre(clienteDeLaApi(sesion.token), sobreId);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return <ErrorDeCarga titulo="No pudimos cargar este sobre" />;
  }
  const { sobre } = lectura.datos.sobre;
  if (sobre.tipo !== 'gasto' && sobre.tipo !== 'ahorro') {
    notFound();
  }
  return <EditarSobre sobre={{ id: sobre.id, tipo: sobre.tipo, nombre: sobre.nombre, meta: montoParaEditar(sobre.montoObjetivo), icono: sobre.icono, descripcion: sobre.descripcion }} />;
}

export default async function PaginaDeEditarSobre({ params }: { readonly params: Promise<{ readonly sobreId: string }> }) {
  const { sobreId } = await params;
  return (
    <MarcoDeCaptura titulo="Editar sobre">
      <Suspense fallback={<EsqueletoDeLista filas={2} />}>
        <Contenido sobreId={decodeURIComponent(sobreId)} />
      </Suspense>
    </MarcoDeCaptura>
  );
}
