export function BarraDeAvance({ metiste, gastaste }: { readonly metiste: string; readonly gastaste: string }) {
  return (
    <span role="img" aria-label={`Metiste ${metiste}% de la meta y gastaste ${gastaste}%`} className="relative block h-2.5 overflow-hidden rounded-pastilla bg-borde">
      <span className="absolute inset-y-0 left-0 rounded-pastilla bg-casilla" style={{ width: `${metiste}%` }} />
      <span className="absolute inset-y-0 left-0 rounded-pastilla bg-tinta" style={{ width: `${gastaste}%` }} />
    </span>
  );
}

export function LeyendaDeAvance() {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-3.5 text-xs text-tenue">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-pastilla bg-casilla" />
        Metiste
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-pastilla bg-tinta" />
        Gastaste
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-pastilla bg-borde" />
        Falta meter
      </span>
    </span>
  );
}
