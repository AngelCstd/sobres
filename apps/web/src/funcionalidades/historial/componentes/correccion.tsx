'use client';

import { useRouter } from 'next/navigation';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { Registro } from '@/funcionalidades/registro/componentes/registro';
import type { CatalogoDeRegistro } from '@/funcionalidades/registro/servicios/catalogo-de-registro';
import type { InicialDelRegistro } from '@/funcionalidades/registro/servicios/inicial-del-registro';
import { ConAccionesDeCorreccion } from './con-acciones-de-correccion';

export function Correccion({ transaccionId, inicial, catalogo }: { readonly transaccionId: string; readonly inicial: InicialDelRegistro; readonly catalogo: CatalogoDeRegistro }) {
  const router = useRouter();
  return (
    <ConAccionesDeCorreccion transaccionId={transaccionId}>
      <Registro
        formulario={inicial.formulario}
        catalogo={catalogo}
        inicial={inicial}
        titulo="Editar movimiento"
        alCorregir={(nuevoId) => {
          router.replace(RUTAS.movimiento(nuevoId));
        }}
      />
    </ConAccionesDeCorreccion>
  );
}
