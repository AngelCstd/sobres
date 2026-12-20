import { useState } from 'react';
import type { OpcionDelCatalogo } from '@/funcionalidades/onboarding/servicios/catalogo-del-pago';
import { useAccionesDelRegistro } from './acciones-del-registro';

export function useCuentasNuevas(iniciales: readonly OpcionDelCatalogo[], tipo: 'persona' | 'ingreso', detalle: string) {
  const { crearCuenta } = useAccionesDelRegistro();
  const [opciones, setOpciones] = useState(iniciales);
  const [error, setError] = useState<string | null>(null);
  return {
    opciones,
    error,
    nombres: opciones.map((opcion) => opcion.titulo),
    agregar: (nombre: string) => {
      setError(null);
      void crearCuenta(nombre, tipo).then((resultado) => {
        if (resultado.tipo === 'listo') {
          setOpciones((previas) => [...previas, { valor: resultado.id, titulo: nombre, detalle }]);
          return;
        }
        setError(resultado.mensaje);
      });
    },
  };
}
