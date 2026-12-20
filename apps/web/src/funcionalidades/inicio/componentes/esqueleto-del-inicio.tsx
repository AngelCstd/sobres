function Hueso({ className }: { readonly className: string }) {
  return <span aria-hidden="true" className={`block rounded-xl bg-borde ${className}`} />;
}

export function EsqueletoDelInicio() {
  return (
    <main aria-busy="true" className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <span role="status" className="sr-only">
        Cargando tu inicio…
      </span>
      <div className="flex items-center justify-between">
        <Hueso className="h-10 w-52 rounded-pastilla" />
        <Hueso className="h-11 w-11 rounded-pastilla" />
      </div>
      <div className="flex flex-col gap-3 px-1">
        <Hueso className="h-3.5 w-16" />
        <Hueso className="h-11 w-56" />
      </div>
      <Hueso className="h-40 w-full rounded-tarjeta" />
      <div className="flex flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie">
        {[0, 1, 2, 3].map((fila) => (
          <div key={fila} className="flex items-center gap-3 border-t border-fondo px-4 py-3 first:border-t-0">
            <Hueso className="h-10 w-10 rounded-pastilla" />
            <span className="flex flex-1 flex-col gap-2">
              <Hueso className="h-3 w-3/5" />
              <Hueso className="h-2.5 w-2/5" />
            </span>
            <Hueso className="h-3 w-14" />
          </div>
        ))}
      </div>
    </main>
  );
}
