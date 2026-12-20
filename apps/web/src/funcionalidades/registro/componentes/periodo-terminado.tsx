import { Enlace } from '@/compartido/ui/atomos/enlace';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

export function PeriodoTerminado({ nombre }: { readonly nombre: string | null }) {
  return (
    <section className="flex flex-col gap-3">
      <Alerta>
        <span className="flex flex-col gap-0.5">
          <b>Tu periodo terminó, ciérralo para seguir</b>
          <span>{nombre === null ? 'Ya pasó la fecha de fin de tu periodo.' : `${nombre} ya pasó su fecha de fin.`} Para registrar algo nuevo, primero ciérralo y abre el siguiente.</span>
        </span>
      </Alerta>
      <Enlace href={RUTAS.cerrarPeriodo} variante="principal">
        Cerrar periodo
      </Enlace>
      <Enlace href={RUTAS.inicio} variante="secundario">
        Volver al inicio
      </Enlace>
    </section>
  );
}
