import { type Centavos, centavos } from '@presupuestos/dominio/dinero';
import { montoCorto } from '@/compartido/formato/montos';
import type { OpcionDelCatalogo } from '@/funcionalidades/onboarding/servicios/catalogo-del-pago';

export function nombreYSaldo(opcion: { readonly titulo: string; readonly saldo?: string | undefined; readonly icono?: string | undefined }): string {
  const nombre = opcion.icono === undefined ? opcion.titulo : `${opcion.icono} ${opcion.titulo}`;
  return opcion.saldo === undefined ? nombre : `${nombre} · ${opcion.saldo}`;
}

export function nombreYDetalle(opcion: { readonly titulo: string; readonly detalle?: string | undefined; readonly icono?: string | undefined }): string {
  const nombre = opcion.icono === undefined ? opcion.titulo : `${opcion.icono} ${opcion.titulo}`;
  return opcion.detalle === undefined || opcion.detalle === '' ? nombre : `${nombre} · ${opcion.detalle.charAt(0).toLocaleLowerCase('es-MX')}${opcion.detalle.slice(1)}`;
}

export function textoDelBotonDePasar(monto: Centavos | null): string {
  return monto === null || monto <= 0n ? 'Pasar dinero' : `Pasar ${montoCorto(monto)}`;
}

export function sinSobreDespues(porRepartir: Centavos | null, entraron: Centavos): string | null {
  return porRepartir === null ? null : montoCorto(centavos(porRepartir + entraron));
}

export function nombreDe(opciones: readonly OpcionDelCatalogo[], valor: string): string {
  return opciones.find((opcion) => opcion.valor === valor)?.titulo ?? '';
}
