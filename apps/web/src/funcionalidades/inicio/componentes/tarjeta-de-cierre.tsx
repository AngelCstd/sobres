'use client';

import { Enlace } from '@/compartido/ui/atomos/enlace';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { useCierreGuardado } from '@/funcionalidades/periodos/hooks/use-cierre-guardado';
import { PASOS_DEL_CIERRE } from '@/funcionalidades/periodos/servicios/cierre';
import type { CierreDelInicio } from '../servicios/pantalla-del-inicio';

export function TarjetaDeCierre({ cierre }: { readonly cierre: CierreDelInicio }) {
  const paso = useCierreGuardado();
  const aMedias = paso !== null && paso > 1;
  return (
    <section aria-labelledby="titulo-del-cierre" className="flex flex-col gap-3 rounded-tarjeta bg-tinta p-[22px] text-superficie">
      <h2 id="titulo-del-cierre" className="m-0 text-2xl leading-tight font-bold tracking-tight">
        {aMedias ? cierre.tituloAMedias : cierre.titulo}
      </h2>
      <p className="m-0 text-sm leading-relaxed text-casilla">
        {aMedias
          ? `Ibas en el paso ${String(paso)} de ${String(PASOS_DEL_CIERRE)} y guardamos lo que elegiste. Puedes regresar a cambiarlo. Lo que registres mientras tanto cuenta en ${cierre.mes}.`
          : cierre.detalle}
      </p>
      <Enlace href={RUTAS.cerrarPeriodo} variante="claro" className="self-start">
        {aMedias ? 'Continuar cierre' : cierre.accion}
      </Enlace>
    </section>
  );
}
