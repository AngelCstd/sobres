import { useState } from 'react';
import type { FilaLeida } from '../esquemas/historial';
import type { PaginaDelHistorial } from '../servicios/leer-historial';
import type { Filtro } from '../servicios/pantalla-del-historial';
import { useAccionesDelHistorial } from './acciones-del-historial';

export function usePaginas(primera: PaginaDelHistorial, filtro: Filtro) {
  const { cargarMas } = useAccionesDelHistorial();
  const [filas, setFilas] = useState<readonly FilaLeida[]>(primera.filas);
  const [siguiente, setSiguiente] = useState(primera.siguiente);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return {
    filas,
    hayMas: siguiente !== null,
    cargando,
    error,
    cargarMas: () => {
      if (siguiente === null || cargando) {
        return;
      }
      setCargando(true);
      setError(null);
      void cargarMas(filtro, siguiente).then((resultado) => {
        setCargando(false);
        if (resultado.tipo === 'error') {
          setError(resultado.mensaje);
          return;
        }
        setFilas((antes) => [...antes, ...resultado.pagina.filas]);
        setSiguiente(resultado.pagina.siguiente);
      });
    },
  };
}
