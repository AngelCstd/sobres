import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { PaginaDelPeriodo } from '../pagina-del-periodo';

export default async function PaginaDeUnPeriodo({ params }: { readonly params: Promise<{ readonly periodoId: string }> }) {
  const { periodoId } = await params;
  return <PaginaDelPeriodo periodoId={decodeURIComponent(periodoId)} volverA={RUTAS.periodosAnteriores} />;
}
