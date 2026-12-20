export type AvisoDeListo = {
  readonly texto: string;
  readonly transaccionId: string | null;
  readonly grupoId?: string | undefined;
  readonly fase: 'visible' | 'deshaciendo' | 'deshecho';
  readonly error: string | null;
};

export type AccionDelAviso =
  | { readonly tipo: 'mostrar'; readonly texto: string; readonly transaccionId: string | null; readonly grupoId?: string | undefined }
  | { readonly tipo: 'deshacer' }
  | { readonly tipo: 'deshecho'; readonly error: string | null }
  | { readonly tipo: 'cerrar' };

export function sePuedeDeshacerElAviso(aviso: AvisoDeListo): boolean {
  return aviso.transaccionId !== null || aviso.grupoId !== undefined;
}

export const TEXTO_DE_DESHECHO = 'Lo deshicimos. No quedó nada registrado.';

export function avanzarAviso(aviso: AvisoDeListo | null, accion: AccionDelAviso): AvisoDeListo | null {
  switch (accion.tipo) {
    case 'mostrar':
      return { texto: accion.texto, transaccionId: accion.transaccionId, grupoId: accion.grupoId, fase: 'visible', error: null };
    case 'deshacer':
      return aviso?.fase === 'visible' ? { ...aviso, fase: 'deshaciendo', error: null } : aviso;
    case 'deshecho':
      if (aviso?.fase !== 'deshaciendo') {
        return aviso;
      }
      return accion.error === null ? { ...aviso, fase: 'deshecho' } : { ...aviso, fase: 'visible', error: accion.error };
    case 'cerrar':
      return aviso?.fase === 'deshaciendo' ? aviso : null;
  }
}
