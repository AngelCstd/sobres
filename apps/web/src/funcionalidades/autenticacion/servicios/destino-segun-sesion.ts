export const RUTA_DE_LOGIN = '/login';
export const RUTA_DE_INICIO = '/';

const RUTAS_PUBLICAS: ReadonlySet<string> = new Set([RUTA_DE_LOGIN]);

export function destinoSegunSesion(ruta: string, haySesion: boolean): string | null {
  const esPublica = RUTAS_PUBLICAS.has(ruta);
  if (!haySesion && !esPublica) {
    return RUTA_DE_LOGIN;
  }
  if (haySesion && esPublica) {
    return RUTA_DE_INICIO;
  }
  return null;
}
