export const RECURSOS = ['resumen', 'sobres', 'cuentas', 'movimientos', 'periodos', 'categorias', 'otros'] as const;

export type Recurso = (typeof RECURSOS)[number];

const DE_LECTURA: readonly (readonly [string, Recurso])[] = [
  ['/resumen', 'resumen'],
  ['/movimientos-entre-sobres', 'movimientos'],
  ['/movimientos', 'movimientos'],
  ['/transacciones', 'movimientos'],
  ['/sobres', 'sobres'],
  ['/cuentas', 'cuentas'],
  ['/tarjetas', 'cuentas'],
  ['/periodos', 'periodos'],
  ['/categorias', 'categorias'],
];

const DINERO: readonly Recurso[] = ['resumen', 'sobres', 'cuentas', 'movimientos', 'periodos', 'categorias'];

const DE_ESCRITURA: readonly (readonly [RegExp, readonly Recurso[]])[] = [
  [/^\/cuentas\/[^/]+\/saldo-de-inversion/, DINERO],
  [/^\/(pagos|ingresos|transferencias|prestamos|deudas|cobros|ajustes|pagos-de-deuda|asignaciones|movimientos-entre-sobres|transacciones)(\/|$|\?)/, DINERO],
  [/^\/sobres(\/|$|\?)/, ['sobres', 'resumen', 'periodos', 'movimientos']],
  [/^\/cuentas(\/|$|\?)/, ['cuentas', 'resumen', 'sobres', 'movimientos']],
  [/^\/categorias(\/|$|\?)/, ['categorias', 'resumen', 'movimientos']],
];

function coincide(ruta: string, prefijo: string): boolean {
  return ruta === prefijo || ruta.startsWith(`${prefijo}/`) || ruta.startsWith(`${prefijo}?`);
}

export function etiqueta(recurso: Recurso, usuarioId: string): string {
  return `${recurso}:${usuarioId}`;
}

export function recursoDeLectura(ruta: string): Recurso {
  return DE_LECTURA.find(([prefijo]) => coincide(ruta, prefijo))?.[1] ?? 'otros';
}

export function etiquetasDeLectura(usuarioId: string, ruta: string): readonly string[] {
  return [etiqueta(recursoDeLectura(ruta), usuarioId)];
}

export function etiquetasAfectadas(usuarioId: string, ruta: string): readonly string[] {
  const recursos = DE_ESCRITURA.find(([patron]) => patron.test(ruta))?.[1] ?? RECURSOS;
  return recursos.map((recurso) => etiqueta(recurso, usuarioId));
}
