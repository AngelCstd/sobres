'use client';

import { useRouter } from 'next/navigation';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAlerta } from '@/compartido/ui/atomos/iconos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

function Hueso({ className }: { readonly className: string }) {
  return <span aria-hidden="true" className={`block rounded-xl bg-borde ${className}`} />;
}

export function EsqueletoDeSobres() {
  return (
    <section aria-busy="true" className="flex flex-col gap-5">
      <span role="status" className="sr-only">
        Cargando…
      </span>
      <Hueso className="h-20 w-full rounded-3xl" />
      <div className="flex flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie">
        {[0, 1, 2, 3, 4, 5].map((fila) => (
          <div key={fila} className="flex items-center gap-3 border-t border-fondo px-4 py-3.5 first:border-t-0">
            <Hueso className="h-10 w-10 rounded-pastilla" />
            <span className="flex flex-1 flex-col gap-2">
              <Hueso className="h-3 w-2/5" />
              <Hueso className="h-2.5 w-3/5" />
            </span>
            <Hueso className="h-3 w-12" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ErrorDeSobres({ sinPeriodo = false, titulo = 'No pudimos cargar tus sobres' }: { readonly sinPeriodo?: boolean; readonly titulo?: string }) {
  const router = useRouter();
  return (
    <section role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-peligro-suave text-peligro-texto">
        <IconoAlerta tamano={26} />
      </span>
      <h2 className="m-0 text-[22px] font-bold">{sinPeriodo ? 'No tienes un periodo abierto' : titulo}</h2>
      <p className="m-0 text-[15px] leading-relaxed text-tenue">
        {sinPeriodo ? 'Crea uno para empezar a repartir tu dinero.' : 'Revisa tu conexión e intenta de nuevo. Tu información está a salvo.'}
      </p>
      {sinPeriodo ? (
        <Enlace href={RUTAS.nuevoPeriodo} variante="principal" className="mt-2 w-auto px-7">
          Crear periodo
        </Enlace>
      ) : (
        <Boton
          className="mt-2 w-auto px-7"
          onClick={() => {
            router.refresh();
          }}
        >
          Reintentar
        </Boton>
      )}
    </section>
  );
}
