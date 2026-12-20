'use client';

import type { ReactNode } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { MontoGrande } from '@/compartido/ui/moleculas/monto-grande';

type PropiedadesDeHojaRapida = {
  readonly titulo: string;
  readonly etiquetaDelMonto: string;
  readonly monto: string;
  readonly alCambiarMonto: (texto: string) => void;
  readonly ayuda?: string;
  readonly children: ReactNode;
  readonly error: string | null;
  readonly enviando: boolean;
  readonly listo: boolean;
  readonly boton: string;
  readonly alEnviar: () => void;
  readonly alCerrar: () => void;
};

export function HojaRapida({ titulo, etiquetaDelMonto, monto, alCambiarMonto, ayuda, children, error, enviando, listo, boton, alEnviar, alCerrar }: PropiedadesDeHojaRapida) {
  return (
    <HojaInferior titulo={titulo} alCerrar={alCerrar}>
      <MontoGrande etiqueta={etiquetaDelMonto} valor={monto} alCambiar={alCambiarMonto} {...(ayuda === undefined ? {} : { ayuda })} />
      {children}
      {error === null ? null : <Alerta>{error}</Alerta>}
      <Boton disabled={!listo || enviando} aria-busy={enviando || undefined} onClick={alEnviar}>
        {enviando ? 'Un momento…' : error === null ? boton : 'Intentar otra vez'}
      </Boton>
    </HojaInferior>
  );
}
