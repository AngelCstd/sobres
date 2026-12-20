export function Medidor({ llenos, tramos, etiqueta }: { readonly llenos: number; readonly tramos: number; readonly etiqueta: string }) {
  return (
    <div role="meter" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={tramos} aria-valuenow={llenos} className="flex h-1.5 overflow-hidden rounded-pastilla bg-borde">
      {Array.from({ length: tramos }, (_, indice) => (
        <span key={indice} className={`flex-1 ${indice < llenos ? 'bg-tinta' : ''}`} />
      ))}
    </div>
  );
}
