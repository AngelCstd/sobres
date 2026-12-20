export const RUTAS = {
  inicio: '/',
  sobres: '/sobres',
  historial: '/historial',
  cuentas: '/cuentas',
  registrar: '/registrar',
  registrarGasto: '/registrar/gasto',
  registrarIngreso: '/registrar/ingreso',
  pasarEntreCuentas: '/registrar/pasar',
  registrarPrestamo: '/registrar/prestamo',
  moverEntreSobres: '/sobres/mover',
  repartir: '/repartir',
  detalleDelPeriodo: '/periodo',
  cerrarPeriodo: '/periodo/cerrar',
  nuevoPeriodo: '/periodo/nuevo',
  miPerfil: '/perfil',
  periodosAnteriores: '/perfil/periodos',
  categorias: '/perfil/categorias',
  nuevaCategoria: '/perfil/categorias/nueva',
  editarCategoria: (id: string) => `/perfil/categorias/${encodeURIComponent(id)}/editar`,
  cuentasArchivadas: '/cuentas/archivadas',
  personas: '/perfil/personas',
  configuracion: '/perfil/configuracion',
  sobre: (id: string) => `/sobres/${encodeURIComponent(id)}`,
  nuevoSobre: '/sobres/nuevo',
  editarSobre: (id: string) => `/sobres/${encodeURIComponent(id)}/editar`,
  cuenta: (id: string) => `/cuentas/${encodeURIComponent(id)}`,
  movimiento: (id: string) => `/historial/${encodeURIComponent(id)}`,
  movimientoEntreSobres: (id: string) => `/historial/sobres/${encodeURIComponent(id)}`,
  corregirMovimiento: (id: string) => `/historial/${encodeURIComponent(id)}/corregir`,
  nuevaCuenta: (tipo?: string) => (tipo === undefined ? '/cuentas/nueva' : `/cuentas/nueva?tipo=${encodeURIComponent(tipo)}`),
  editarCuenta: (id: string) => `/cuentas/${encodeURIComponent(id)}/editar`,
} as const;

export type Pestana = 'inicio' | 'sobres' | 'historial' | 'cuentas';

export const PESTANAS: readonly { readonly pestana: Pestana; readonly nombre: string; readonly ruta: string }[] = [
  { pestana: 'inicio', nombre: 'Inicio', ruta: RUTAS.inicio },
  { pestana: 'sobres', nombre: 'Sobres', ruta: RUTAS.sobres },
  { pestana: 'historial', nombre: 'Historial', ruta: RUTAS.historial },
  { pestana: 'cuentas', nombre: 'Cuentas', ruta: RUTAS.cuentas },
];

function empiezaCon(ruta: string, base: string): boolean {
  return ruta === base || ruta.startsWith(`${base}/`);
}

export function pestanaActiva(ruta: string): Pestana | null {
  if (ruta === RUTAS.inicio || empiezaCon(ruta, RUTAS.detalleDelPeriodo)) {
    return 'inicio';
  }
  const encontrada = PESTANAS.find(({ ruta: base }) => base !== RUTAS.inicio && empiezaCon(ruta, base));
  return encontrada?.pestana ?? null;
}

export function inicialDe(correo: string): string {
  const primera = correo.trim().charAt(0);
  return primera === '' ? '·' : primera.toLocaleUpperCase('es-MX');
}

const TITULOS: Readonly<Record<string, string>> = {
  sobres: 'Sobres',
  historial: 'Historial',
  cuentas: 'Cuentas',
  registrar: 'Registrar',
  repartir: 'Repartir',
  periodo: 'Periodo',
  perfil: 'Mi perfil',
  periodos: 'Periodos anteriores',
  categorias: 'Categorías',
  personas: 'Personas',
  configuracion: 'Configuración',
  cerrar: 'Cerrar periodo',
  nuevo: 'Nuevo periodo',
  mover: 'Mover entre sobres',
};

export function tituloDeLaRuta(segmentos: readonly string[]): string {
  const conocidos = segmentos.flatMap((segmento) => {
    const titulo = TITULOS[segmento];
    return titulo === undefined ? [] : [titulo];
  });
  return conocidos.at(-1) ?? 'Próximamente';
}
