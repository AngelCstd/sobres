import type { ReactNode } from 'react';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoEntreCuentas, IconoFlecha, IconoGasto, IconoIngreso, IconoPrestamo, IconoSobre } from '@/compartido/ui/atomos/iconos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

const OPCIONES: readonly { readonly ruta: string; readonly icono: ReactNode; readonly titulo: string; readonly detalle: string }[] = [
  { ruta: RUTAS.registrarGasto, icono: <IconoGasto />, titulo: 'Gasto', detalle: 'Pagaste algo, solo o con más personas' },
  { ruta: RUTAS.registrarIngreso, icono: <IconoIngreso />, titulo: 'Ingreso', detalle: 'Te cayó dinero: sueldo, un pago, un regalo' },
  { ruta: RUTAS.pasarEntreCuentas, icono: <IconoEntreCuentas />, titulo: 'Pasar entre cuentas', detalle: 'Ej. sacaste del cajero, pasaste a ahorro' },
  { ruta: RUTAS.registrarPrestamo, icono: <IconoPrestamo />, titulo: 'Préstamo', detalle: 'Le prestaste a alguien o te prestaron' },
  { ruta: RUTAS.moverEntreSobres, icono: <IconoSobre />, titulo: 'Mover entre sobres', detalle: 'Pasa dinero de un sobre a otro' },
];

export function OpcionesDeRegistro() {
  return (
    <nav aria-label="Qué registrar">
      <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[20px] border border-borde bg-superficie p-0">
        {OPCIONES.map((opcion) => (
          <li key={opcion.ruta} className="border-b border-borde last:border-b-0">
            <Enlace href={opcion.ruta} variante="simple" className="flex min-h-[68px] items-center gap-3.5 px-4 py-3">
              <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fondo text-tinta">
                {opcion.icono}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-semibold">{opcion.titulo}</span>
                <span className="text-[13px] text-tenue">{opcion.detalle}</span>
              </span>
              <IconoFlecha tamano={16} className="shrink-0 text-tenue" />
            </Enlace>
          </li>
        ))}
      </ul>
    </nav>
  );
}
