import { useReducer } from 'react';
import { type BorradorDePago, editarBorrador, type EncabezadoDePago, type ParteBorrador } from '../servicios/borrador-de-pago';

export function useBorradorDePago(inicial: BorradorDePago) {
  const [borrador, despachar] = useReducer(editarBorrador, inicial);
  return {
    borrador,
    editarEncabezado: (encabezado: EncabezadoDePago) => {
      despachar({ tipo: 'editarEncabezado', encabezado });
    },
    guardarParte: (indice: number | null, parte: ParteBorrador) => {
      despachar({ tipo: 'guardarParte', indice, parte });
    },
    quitarParte: (indice: number) => {
      despachar({ tipo: 'quitarParte', indice });
    },
  };
}
