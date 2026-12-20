export interface RepositorioPerfiles {
  preparar(usuarioId: string): Promise<void>;
  diaDePago(usuarioId: string): Promise<number>;
  hoy(usuarioId: string): Promise<string>;
}
