import { esquemaDeSobres } from '@/funcionalidades/sobres/esquemas/sobres';
import { esquemaDelResumenDelPeriodo, esquemaDeVistaPrevia } from '../esquemas/periodos';
import type { DatosDelCierre } from './cierre';

const PERIODO = { id: 'p-dic', nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31', hoy: '2027-01-02', diasQueQuedan: 0, estado: 'terminado' };

export const RESUMEN_DE_PRUEBA = esquemaDelResumenDelPeriodo.parse({
  periodo: PERIODO,
  entro: '3000000',
  gastaste: '2235000',
  porSobre: [
    { sobreId: 's-auto', nombre: 'Auto', gastado: '115000' },
    { sobreId: 's-super', nombre: 'Súper', gastado: '288000' },
    { sobreId: 's-cero', nombre: 'Gym', gastado: '0' },
  ],
});

const sobre = (id: string, tipo: string, nombre: string, icono: string | null, estado: Record<string, string>) => ({
  sobre: { id, tipo, nombre, montoObjetivo: '0', icono },
  estado,
});

export const SOBRES_DE_PRUEBA = esquemaDeSobres.parse([
  sobre('s-super', 'gasto', 'Súper', '🥦', { asignado: '300000', disponible: '-41000' }),
  sobre('s-auto', 'gasto', 'Auto', '⛽', { asignado: '180000', disponible: '65000' }),
  sobre('s-vet', 'ahorro', 'Veterinario', '🐱', { acumulado: '350000', aportadoEstePeriodo: '50000' }),
  sobre('s-vac', 'ahorro', 'Vacaciones', '🏖️', { acumulado: '640000', aportadoEstePeriodo: '100000' }),
]);

export const VISTA_DE_PRUEBA = esquemaDeVistaPrevia.parse({
  periodoId: 'p-dic',
  sobrantes: [
    { sobreId: 's-auto', nombre: 'Auto', tipo: 'gasto', monto: '65000' },
    { sobreId: 's-comida', nombre: 'Comida', tipo: 'gasto', monto: '67000' },
  ],
  negativos: [{ sobreId: 's-super', nombre: 'Súper', tipo: 'gasto', monto: '-41000' }],
  porRepartir: '40000',
  porRepartirConSobrantes: '172000',
  siguienteSugerido: { inicia: '2027-01-01', termina: '2027-01-31', nombre: 'Enero 2027' },
});

export const DATOS_DEL_CIERRE: DatosDelCierre = { periodo: RESUMEN_DE_PRUEBA.periodo, resumen: RESUMEN_DE_PRUEBA, vista: VISTA_DE_PRUEBA, sobres: SOBRES_DE_PRUEBA };
