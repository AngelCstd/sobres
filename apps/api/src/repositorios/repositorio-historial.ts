import type { GrupoDeSobresDelHistorial, TransaccionDelHistorial } from '@presupuestos/dominio';

export interface CursorDelHistorial {
  readonly fecha: string;
  readonly creada: string;
  readonly id: string;
}

export interface FiltroDelHistorial {
  readonly clases: readonly string[] | null;
  readonly conTransacciones: boolean;
  readonly conSobres: boolean;
  readonly periodoId: string | null;
  readonly cuentaId: string | null;
  readonly sobreId: string | null;
  readonly buscar: string | null;
  readonly antesDe: CursorDelHistorial | null;
}

export type EntradaDelHistorial = (TransaccionDelHistorial | GrupoDeSobresDelHistorial) & { readonly creada: string };

export interface RepositorioHistorial {
  pagina(usuarioId: string, filtro: FiltroDelHistorial, limite: number): Promise<EntradaDelHistorial[]>;
  transaccion(usuarioId: string, transaccionId: string): Promise<TransaccionDelHistorial | null>;
  grupoDeSobres(usuarioId: string, grupoId: string): Promise<GrupoDeSobresDelHistorial | null>;
}
