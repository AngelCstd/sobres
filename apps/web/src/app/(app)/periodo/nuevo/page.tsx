import { hoyComoFecha, mesDe } from '@/funcionalidades/onboarding/esquemas/periodo';
import { crearMiPeriodo } from '@/funcionalidades/periodos/acciones/crear-periodo';
import { NuevoPeriodo } from '@/funcionalidades/periodos/componentes/nuevo-periodo';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';

export default function PaginaDeNuevoPeriodo() {
  const hoy = new Date();
  return (
    <MarcoDeCaptura titulo="Nuevo periodo">
      <NuevoPeriodo sugerido={mesDe(hoy)} hoy={hoyComoFecha(hoy)} crear={crearMiPeriodo} />
    </MarcoDeCaptura>
  );
}
