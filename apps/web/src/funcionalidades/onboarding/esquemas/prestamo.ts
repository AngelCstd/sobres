import { z } from 'zod';
import { elegido, fecha, montoPositivo, nota } from '@/compartido/formularios/campos';

export const esquemaDePrestamo = z.object({
  personaId: elegido('Elige a quién le prestas.'),
  cuentaId: elegido('Elige de qué cuenta sale.'),
  sobreId: elegido('Elige de qué sobre sale.'),
  monto: montoPositivo,
  fecha,
  descripcion: z.string().trim().min(1, { error: 'Escribe para qué fue.' }).max(120, { error: 'Usa 120 letras o menos.' }),
  nota,
});

export type PrestamoCapturado = z.output<typeof esquemaDePrestamo>;
