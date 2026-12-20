import { useState, useTransition } from 'react';
import type { DemoParaPasar } from '../esquemas/demo-para-pasar';
import { demoParaPasar } from '../servicios/demo-para-pasar';
import type { EstadoDeOnboarding } from '../servicios/onboarding';
import type { Hechos, ResultadoDePasar } from '../servicios/pasar-demo';
import { alternar, type Seleccion, seleccionInicial } from '../servicios/resumen-del-demo';

export type PasarDemo = (demo: DemoParaPasar, hechos: Hechos) => Promise<ResultadoDePasar>;

export function usePasarAMiCuenta(estado: EstadoDeOnboarding, pasar: PasarDemo) {
  const [seleccion, setSeleccion] = useState<Seleccion>(() => seleccionInicial(estado));
  const [resultado, setResultado] = useState<ResultadoDePasar | null>(null);
  const [pasando, iniciarTransicion] = useTransition();

  function pasarSeleccion(sinPendiente = false) {
    const demo = demoParaPasar(estado, seleccion);
    if (demo === null) {
      return;
    }
    const hechos = resultado?.tipo === 'fallo' ? resultado.hechos : {};
    const aPasar = sinPendiente ? { ...demo, pagos: demo.pagos.filter((pago) => hechos[pago.id] !== undefined) } : demo;
    iniciarTransicion(async () => {
      setResultado(await pasar(aPasar, hechos));
    });
  }

  return {
    seleccion,
    resultado,
    pasando,
    alternar: (clave: string) => {
      setSeleccion((anterior) => alternar(estado, anterior, clave));
    },
    pasar: () => {
      pasarSeleccion();
    },
    seguirSinMovimientos: () => {
      pasarSeleccion(true);
    },
  };
}
