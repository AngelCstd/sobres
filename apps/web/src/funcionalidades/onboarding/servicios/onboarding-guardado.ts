import { esquemaDelOnboardingGuardado, VERSION_DEL_GUARDADO } from '../esquemas/onboarding-guardado';
import { ESTADO_INICIAL_DE_ONBOARDING, type EstadoDeOnboarding } from './onboarding';

export function claveDelOnboarding(usuarioId: string): string {
  return `presupuestos:onboarding:${usuarioId}`;
}

export function guardarComoTexto(estado: EstadoDeOnboarding): string {
  return JSON.stringify({ v: VERSION_DEL_GUARDADO, estado }, (_clave, valor: unknown) => (typeof valor === 'bigint' ? valor.toString() : valor));
}

export function leerGuardado(texto: string | null): EstadoDeOnboarding | null {
  if (texto === null) {
    return null;
  }
  try {
    const lectura = esquemaDelOnboardingGuardado.safeParse(JSON.parse(texto));
    return lectura.success ? lectura.data.estado : null;
  } catch {
    return null;
  }
}

export function estaVacio(estado: EstadoDeOnboarding): boolean {
  return guardarComoTexto(estado) === guardarComoTexto(ESTADO_INICIAL_DE_ONBOARDING);
}

export function seRetomaAMitad(guardado: EstadoDeOnboarding | null): boolean {
  return guardado !== null && guardado.paso !== 'bienvenida';
}
