import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { FormularioDeSobreNuevo } from '@/funcionalidades/sobres/componentes/formularios-de-sobre';

export default function PaginaDeNuevoSobre() {
  return (
    <MarcoDeCaptura titulo="Nuevo sobre">
      <FormularioDeSobreNuevo />
    </MarcoDeCaptura>
  );
}
