import { LineaDeTiempo } from '@/compartido/ui/moleculas/linea-de-tiempo';

const HITOS_DEL_EJEMPLO = [
  { clave: 'diciembre', contenido: 'Diciembre: apartas $3,000 para el súper, $500 para el internet y $1,000 para tu ahorro.' },
  { clave: 'cierre', contenido: 'Termina diciembre: lo que te sobró del súper y del internet regresa para que lo repartas otra vez.' },
  { clave: 'enero', contenido: 'Enero: vuelves a llenar tus sobres. Tu ahorro no se reinicia: sigue creciendo.' },
];

export function EjemploDePeriodo() {
  return (
    <section aria-label="Ejemplo de un periodo" className="flex flex-col gap-3 rounded-tarjeta border border-borde bg-superficie p-5">
      <LineaDeTiempo hitos={HITOS_DEL_EJEMPLO} marcador="punto" />
      <p className="m-0 text-[15px] leading-relaxed text-tenue">
        A cada tramo de fechas, como diciembre, le llamamos <strong className="font-semibold text-tinta">periodo</strong>.
      </p>
    </section>
  );
}
