'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { FormularioDePeriodo } from '@/funcionalidades/onboarding/componentes/formulario-de-periodo';
import type { PeriodoDemo } from '@/funcionalidades/onboarding/servicios/onboarding';
import type { ResultadoDeCrearPeriodo } from '../servicios/crear-periodo';

type PropiedadesDeNuevoPeriodo = {
  readonly sugerido: PeriodoDemo;
  readonly hoy: string;
  readonly crear: (periodo: PeriodoDemo) => Promise<ResultadoDeCrearPeriodo>;
};

export function NuevoPeriodo({ sugerido, hoy, crear }: PropiedadesDeNuevoPeriodo) {
  const router = useRouter();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function guardar(periodo: PeriodoDemo) {
    if (guardando) {
      return;
    }
    setGuardando(true);
    setError(null);
    void crear(periodo).then((resultado) => {
      if (resultado.tipo === 'listo') {
        router.replace('/');
        return;
      }
      setGuardando(false);
      setError(resultado.mensaje);
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <p className="m-0 text-[15px] leading-relaxed text-tenue">Elige para qué fechas vas a planear tu dinero.</p>
      {error === null ? null : <Alerta>{error}</Alerta>}
      <FormularioDePeriodo sugerido={sugerido} guardado={null} hoy={hoy} alGuardar={guardar} guardando={guardando} textoDelBoton={error === null ? 'Crear periodo' : 'Intentar otra vez'} />
    </div>
  );
}
