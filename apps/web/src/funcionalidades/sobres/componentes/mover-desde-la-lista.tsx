'use client';

import { useRouter } from 'next/navigation';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { useAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import type { OpcionDeSobre } from '../servicios/opciones-de-sobres';
import type { PantallaDeSobres } from '../servicios/pantalla-de-sobres';
import { HojaDeMover } from './hoja-de-mover';
import { ListaDeSobres } from './lista-de-sobres';

export function MoverDesdeLaLista({ pantalla, opciones }: { readonly pantalla: PantallaDeSobres; readonly opciones: readonly OpcionDeSobre[] }) {
  const router = useRouter();
  const { avisar } = useAvisoDeListo();
  return (
    <>
      <ListaDeSobres pantalla={pantalla} />
      <HojaDeMover
        opciones={opciones}
        alTerminar={(texto, grupoId) => {
          if (texto !== null) {
            avisar(texto, null, grupoId);
          }
          router.replace(RUTAS.sobres);
        }}
      />
    </>
  );
}
