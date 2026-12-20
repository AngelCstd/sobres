import type { Centavos } from '@presupuestos/dominio';
import type { Repositorios, Sobre, TipoSobrePropio } from '../repositorios/index.js';

export interface PedidoDeSobre {
  readonly usuarioId: string;
  readonly nombre: string;
  readonly tipo: TipoSobrePropio;
  readonly montoObjetivo: Centavos;
  readonly icono: string | null;
  readonly descripcion: string | null;
}

export function crearSobre(repos: Repositorios, pedido: PedidoDeSobre): Promise<Sobre> {
  return repos.sobres.crear(pedido);
}
