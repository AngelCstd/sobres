export function mismoNombre(uno: string, otro: string): boolean {
  return uno.trim().toLocaleLowerCase('es-MX') === otro.trim().toLocaleLowerCase('es-MX');
}

export function nombreUsado(usados: readonly string[], nombre: string): boolean {
  return usados.some((usado) => mismoNombre(usado, nombre));
}
