export function IndicadorDeCarga({ etiqueta }: { readonly etiqueta: string }) {
  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={etiqueta}
      className="inline-flex h-12 w-12 animate-spin rounded-pastilla border-4 border-borde border-t-tinta motion-reduce:animate-none"
    />
  );
}
