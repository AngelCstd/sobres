export function BarraDeProgreso({ actual, total, etiqueta }: { readonly actual: number; readonly total: number; readonly etiqueta: string }) {
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={actual}
      className="flex flex-1 gap-1.5"
    >
      {Array.from({ length: total }, (_, indice) => (
        <span key={indice} className={`h-1.5 flex-1 rounded-pastilla ${indice < actual ? 'bg-tinta' : 'bg-borde'}`} />
      ))}
    </div>
  );
}
