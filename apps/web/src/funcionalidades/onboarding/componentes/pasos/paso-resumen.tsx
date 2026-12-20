'use client';

import { Boton } from '@/compartido/ui/atomos/boton';
import { GrupoDeCasillas } from '@/compartido/ui/moleculas/grupo-de-casillas';
import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';
import { type PasarDemo, usePasarAMiCuenta } from '../../hooks/use-pasar-a-mi-cuenta';
import { type EstadoDeOnboarding, progresoDe } from '../../servicios/onboarding';
import { cuantasCosas, gruposDelResumen } from '../../servicios/resumen-del-demo';
import { PantallaDeFallo } from '../pantalla-de-fallo';
import { PantallaDeListo } from '../pantalla-de-listo';
import { PantallaDePasando } from '../pantalla-de-pasando';

type PropiedadesDePaso = {
  readonly estado: EstadoDeOnboarding;
  readonly pasar: PasarDemo;
  readonly alRegresar: () => void;
  readonly alEmpezarDeCero: () => void;
};

export function PasoResumen({ estado, pasar, alRegresar, alEmpezarDeCero }: PropiedadesDePaso) {
  const { seleccion, resultado, pasando, alternar, pasar: pasarSeleccion, seguirSinMovimientos } = usePasarAMiCuenta(estado, pasar);

  if (pasando) {
    return <PantallaDePasando />;
  }
  if (resultado?.tipo === 'listo') {
    return <PantallaDeListo resultado={resultado} />;
  }
  if (resultado?.tipo === 'fallo') {
    return <PantallaDeFallo resultado={resultado} pasando={pasando} alReintentar={pasarSeleccion} alSeguirSinMovimientos={seguirSinMovimientos} />;
  }
  const cantidad = cuantasCosas(seleccion);
  return (
    <PlantillaDePaso
      guia="¡Lo hiciste! Esto fue una práctica, pero no tienes que capturarlo otra vez. Elige qué quieres pasar a tu cuenta real."
      titulo="Lo que creaste"
      progreso={progresoDe('resumen')}
      alRegresar={alRegresar}
      pie={
        <>
          <Boton onClick={pasarSeleccion}>{`Pasar ${String(cantidad)} ${cantidad === 1 ? 'cosa' : 'cosas'} a mi cuenta`}</Boton>
          <Boton variante="fantasma" tamano="mediano" onClick={alEmpezarDeCero}>
            Empezar desde cero
          </Boton>
        </>
      }
    >
      {gruposDelResumen(estado).map((grupo) => (
        <GrupoDeCasillas
          key={grupo.titulo}
          titulo={grupo.titulo}
          nota={grupo.nota}
          alAlternar={alternar}
          elementos={grupo.elementos.map((elemento) => ({ ...elemento, marcado: seleccion.has(elemento.clave) }))}
        />
      ))}
    </PlantillaDePaso>
  );
}
