import { type Centavos, SobreDeSistema, SobreNoEncontrado } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';

export interface PedidoDeEdicionDeSobre {
  readonly usuarioId: string;
  readonly sobreId: string;
  readonly nombre?: string;
  readonly montoObjetivo?: Centavos;
  readonly icono?: string | null;
  readonly descripcion?: string | null;
  readonly archivado?: boolean;
}

async function exigirSobrePropio(repos: Repositorios, usuarioId: string, sobreId: string): Promise<void> {
  const sobre = await repos.sobres.buscarAunqueArchivado(usuarioId, sobreId);
  if (sobre === null) {
    throw new SobreNoEncontrado();
  }
  if (sobre.tipo === 'por_repartir' || sobre.tipo === 'pago_tarjeta') {
    throw new SobreDeSistema();
  }
}

export async function editarSobre(repos: Repositorios, pedido: PedidoDeEdicionDeSobre): Promise<void> {
  await exigirSobrePropio(repos, pedido.usuarioId, pedido.sobreId);
  await repos.sobres.editar(pedido.usuarioId, pedido.sobreId, {
    ...(pedido.nombre === undefined ? {} : { nombre: pedido.nombre }),
    ...(pedido.montoObjetivo === undefined ? {} : { montoObjetivo: pedido.montoObjetivo }),
    ...(pedido.icono === undefined ? {} : { icono: pedido.icono }),
    ...(pedido.descripcion === undefined ? {} : { descripcion: pedido.descripcion }),
    ...(pedido.archivado === undefined ? {} : { archivado: pedido.archivado }),
  });
}

export async function eliminarSobre(repos: Repositorios, usuarioId: string, sobreId: string): Promise<void> {
  await exigirSobrePropio(repos, usuarioId, sobreId);
  await repos.sobres.eliminar(usuarioId, sobreId);
}
