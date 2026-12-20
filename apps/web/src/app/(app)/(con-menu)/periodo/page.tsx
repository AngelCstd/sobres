import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { PaginaDelPeriodo } from './pagina-del-periodo';

export default function PaginaDelPeriodoActual() {
  return <PaginaDelPeriodo periodoId={null} volverA={RUTAS.inicio} />;
}
