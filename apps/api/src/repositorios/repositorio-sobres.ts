import type { Centavos } from '@presupuestos/dominio';
import type { CambiosDeSobre, OpcionesDeLista, Sobre, SobreDetallado, SobreEditable, TipoSobrePropio } from './tipos.js';

export interface SobreNuevo {
  readonly usuarioId: string;
  readonly nombre: string;
  readonly tipo: TipoSobrePropio;
  readonly montoObjetivo: Centavos;
  readonly icono?: string | null;
  readonly descripcion?: string | null;
}

export interface RepositorioSobres {
  buscar(usuarioId: string, sobreId: string): Promise<Sobre | null>;
  buscarPagoDeTarjeta(usuarioId: string, cuentaTarjetaId: string): Promise<Sobre | null>;
  buscarPorRepartir(usuarioId: string): Promise<Sobre>;
  crear(sobre: SobreNuevo): Promise<Sobre>;
  listar(usuarioId: string, opciones?: OpcionesDeLista): Promise<SobreDetallado[]>;
  buscarAunqueArchivado(usuarioId: string, sobreId: string): Promise<SobreEditable | null>;
  editar(usuarioId: string, sobreId: string, cambios: CambiosDeSobre): Promise<void>;
  eliminar(usuarioId: string, sobreId: string): Promise<void>;
}
