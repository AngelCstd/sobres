import { Proximamente } from '@/funcionalidades/navegacion/componentes/proximamente';
import { tituloDeLaRuta } from '@/funcionalidades/navegacion/servicios/rutas';

export default async function PaginaPendiente({ params }: { readonly params: Promise<{ readonly pendiente: readonly string[] }> }) {
  const { pendiente } = await params;
  return <Proximamente titulo={tituloDeLaRuta(pendiente)} />;
}
