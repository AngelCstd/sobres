import { clienteDeLaApi } from './cliente';

export async function prepararUsuarioEnLaApi(token: string): Promise<boolean> {
  const respuesta = await clienteDeLaApi(token)({ metodo: 'POST', ruta: '/inicio' });
  return respuesta.ok;
}
