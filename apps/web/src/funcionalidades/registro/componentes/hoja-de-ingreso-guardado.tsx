import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

export type IngresoGuardado = { readonly entraron: string; readonly cuenta: string; readonly sinSobre: string | null };

export function HojaDeIngresoGuardado({ ingreso, alTerminar }: { readonly ingreso: IngresoGuardado; readonly alTerminar: () => void }) {
  return (
    <HojaInferior titulo="Guardamos tu ingreso" alCerrar={alTerminar}>
      <p className="m-0 rounded-control bg-tono-salvia px-3.5 py-3 text-sm font-semibold text-exito">
        Entraron {ingreso.entraron} a {ingreso.cuenta}.
      </p>
      <p className="m-0 text-[15px] leading-relaxed text-aviso-texto">
        {ingreso.sinSobre === null ? (
          'Quedó sin sobre. ¿Lo repartes de una vez?'
        ) : (
          <>
            Ahora tienes <b>{ingreso.sinSobre}</b> sin sobre. ¿Lo repartes de una vez?
          </>
        )}
      </p>
      <Enlace href={RUTAS.repartir} variante="principal">
        Repartir ahora
      </Enlace>
      <Boton variante="fantasma" tamano="mediano" onClick={alTerminar}>
        Después
      </Boton>
    </HojaInferior>
  );
}
