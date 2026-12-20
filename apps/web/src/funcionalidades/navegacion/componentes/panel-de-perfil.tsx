'use client';

import type { ReactNode } from 'react';
import { useSesion } from '@/compartido/sesion/contexto-de-sesion';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { IconoEngrane, IconoEtiqueta, IconoFlecha, IconoPersona, IconoReloj } from '@/compartido/ui/atomos/iconos';
import { PanelLateral } from '@/compartido/ui/moleculas/panel-lateral';
import { cerrarSesion } from '@/funcionalidades/autenticacion/acciones/iniciar-sesion';
import { inicialDe, RUTAS } from '../servicios/rutas';

const OPCIONES: readonly { readonly nombre: string; readonly ruta: string; readonly icono: ReactNode }[] = [
  { nombre: 'Categorías', ruta: RUTAS.categorias, icono: <IconoEtiqueta /> },
  { nombre: 'Personas', ruta: RUTAS.personas, icono: <IconoPersona /> },
  { nombre: 'Periodos anteriores', ruta: RUTAS.periodosAnteriores, icono: <IconoReloj /> },
  { nombre: 'Configuración', ruta: RUTAS.configuracion, icono: <IconoEngrane /> },
];

export function PanelDePerfil({ alCerrar }: { readonly alCerrar: () => void }) {
  const { correo, nombre } = useSesion();
  return (
    <PanelLateral etiqueta="Tu perfil y menú" alCerrar={alCerrar}>
      <div className="flex items-center gap-3.5 px-1">
        <span aria-hidden="true" className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-pastilla bg-tinta text-2xl font-bold text-superficie">
          {inicialDe(nombre ?? correo)}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          {nombre === null || nombre === undefined ? null : <b className="truncate text-lg">{nombre}</b>}
          <span className="truncate text-[13px] text-tenue">{correo}</span>
        </span>
      </div>
      <Enlace href={RUTAS.miPerfil} variante="secundario">
        Ver mi perfil
      </Enlace>
      <nav aria-label="Más opciones">
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-3xl border border-borde bg-superficie p-0">
          {OPCIONES.map((opcion) => (
            <li key={opcion.ruta} className="border-t border-fondo first:border-t-0">
              <Enlace href={opcion.ruta} variante="simple" className="flex min-h-14 items-center gap-3.5 px-4 text-base font-medium">
                {opcion.icono}
                <span className="flex-1">{opcion.nombre}</span>
                <IconoFlecha tamano={16} className="text-marcador" />
              </Enlace>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex-1" />
      <Formulario action={cerrarSesion} className="flex flex-col">
        <Boton type="submit" variante="peligro-con-borde">
          Cerrar sesión
        </Boton>
      </Formulario>
    </PanelLateral>
  );
}
