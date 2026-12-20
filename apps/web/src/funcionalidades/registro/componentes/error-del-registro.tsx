'use client';

import { useRouter } from 'next/navigation';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

export function ErrorDelRegistro({ sinPeriodo = false }: { readonly sinPeriodo?: boolean }) {
  const router = useRouter();
  if (sinPeriodo) {
    return (
      <section className="flex flex-col gap-3">
        <Alerta>No tienes un periodo abierto. Crea uno para empezar a registrar.</Alerta>
        <Enlace href={RUTAS.nuevoPeriodo} variante="principal">
          Crear periodo
        </Enlace>
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-3">
      <Alerta>No pudimos cargar tus cuentas y sobres. Revisa tu conexión e inténtalo otra vez.</Alerta>
      <Boton
        onClick={() => {
          router.refresh();
        }}
      >
        Reintentar
      </Boton>
    </section>
  );
}
