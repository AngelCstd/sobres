import type { Repositorios } from '../repositorios/index.js';

export async function prepararUsuario(repos: Repositorios, usuarioId: string): Promise<void> {
  await repos.perfiles.preparar(usuarioId);
}
