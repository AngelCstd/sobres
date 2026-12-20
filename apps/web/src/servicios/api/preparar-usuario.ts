import { clienteSinCache } from './cliente';

export async function prepararUsuarioEnLaApi(token: string): Promise<boolean> {
  const respuesta = await clienteSinCache(token)({ metodo: 'POST', ruta: '/inicio' });
  return respuesta.ok;
}
