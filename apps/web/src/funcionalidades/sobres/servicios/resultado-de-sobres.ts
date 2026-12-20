export type ResultadoDeSobres = { readonly tipo: 'listo'; readonly grupoId?: string | null } | { readonly tipo: 'error'; readonly mensaje: string };
