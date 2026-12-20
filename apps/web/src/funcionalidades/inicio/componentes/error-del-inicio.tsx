'use client';

import { useRouter } from 'next/navigation';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAlerta } from '@/compartido/ui/atomos/iconos';
import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

export function ErrorDelInicio({ sinPeriodo = false }: { readonly sinPeriodo?: boolean }) {
  const router = useRouter();
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <header className="flex min-h-11 items-center justify-end">
        <BotonDePerfil />
      </header>
      <section role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-peligro-suave text-peligro-texto">
          <IconoAlerta tamano={26} />
        </span>
        <h1 className="m-0 text-[22px] font-bold">{sinPeriodo ? 'No tienes un periodo abierto' : 'No pudimos cargar tu inicio'}</h1>
        <p className="m-0 text-[15px] leading-relaxed text-tenue">
          {sinPeriodo ? 'Crea uno para empezar a repartir y registrar.' : 'Revisa tu conexión e intenta de nuevo. Tu información está a salvo.'}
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
    </main>
  );
}
