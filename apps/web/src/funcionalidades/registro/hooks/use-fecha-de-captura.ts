import { useState } from 'react';
import { fechaRelativa } from '@/compartido/formato/fechas';
import { fechaDentroDelPeriodo } from '@/funcionalidades/onboarding/esquemas/encabezado-de-pago';
import { dentroDelPeriodo } from '../esquemas/formularios';

type Periodo = { readonly inicia: string; readonly termina: string; readonly hoy: string };

function conMayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-MX') + texto.slice(1);
}

export function useFechaDeCaptura(periodo: Periodo, inicial: string | null = null) {
  const [fecha, setFecha] = useState(() => fechaDentroDelPeriodo(periodo, inicial ?? periodo.hoy));
  return {
    fecha,
    texto: conMayuscula(fechaRelativa(fecha, periodo.hoy)),
    cambiar: (dia: string) => {
      if (dentroDelPeriodo(periodo, dia)) {
        setFecha(dia);
      }
    },
  };
}
