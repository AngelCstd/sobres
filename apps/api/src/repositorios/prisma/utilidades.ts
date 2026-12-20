const PATRON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function esUuid(valor: string): boolean {
  return PATRON_UUID.test(valor);
}

export function aFecha(texto: string): Date {
  return new Date(`${texto}T00:00:00Z`);
}

export function deFecha(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}
