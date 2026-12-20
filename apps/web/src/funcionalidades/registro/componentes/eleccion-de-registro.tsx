import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { MarcoDelRegistro } from './marco-del-registro';
import { OpcionesDeRegistro } from './opciones-de-registro';

export function EleccionDeRegistro() {
  return (
    <MarcoDelRegistro titulo="¿Qué quieres registrar?" volverA={RUTAS.inicio} textoDeVolver="Inicio">
      <OpcionesDeRegistro />
    </MarcoDelRegistro>
  );
}
