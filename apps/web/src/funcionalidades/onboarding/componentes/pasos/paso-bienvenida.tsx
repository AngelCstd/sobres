import { Boton } from '@/compartido/ui/atomos/boton';
import { LineaDeTiempo } from '@/compartido/ui/moleculas/linea-de-tiempo';
import { PlantillaDePaso } from '@/compartido/ui/plantillas/plantilla-de-paso';

const PASOS_DEL_RECORRIDO = ['Tu periodo', 'Tus cuentas', 'Tu primer sobre', 'Una categoría', 'Un gasto', 'Un préstamo'].map((paso) => ({
  clave: paso,
  contenido: paso,
}));

export function PasoBienvenida({ alEmpezar }: { readonly alEmpezar: () => void }) {
  return (
    <PlantillaDePaso
      guia="¡Hola! Te acompaño a armar tu primer presupuesto. Es una práctica: nada se guarda hasta el final."
      titulo="Vamos paso a paso"
      explicacion="Vas a crear un periodo, tus cuentas, un sobre, una categoría, un gasto y un préstamo. Al terminar te enseño todo lo que hiciste y decides si lo pasas a tu cuenta real."
      pie={<Boton onClick={alEmpezar}>Empezar</Boton>}
    >
      <LineaDeTiempo hitos={PASOS_DEL_RECORRIDO} marcador="numero" />
    </PlantillaDePaso>
  );
}
