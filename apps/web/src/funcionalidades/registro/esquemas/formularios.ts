import { z } from 'zod';
import { elegido, fecha, montoPositivo, nota } from '@/compartido/formularios/campos';

const descripcionOpcional = z.string().trim().max(120, { error: 'Usa 120 letras o menos.' }).default('');

export const esquemaDeIngreso = z.object({
  monto: montoPositivo,
  fuenteId: elegido('Elige de dónde te llegó.'),
  cuentaId: elegido('Elige a qué cuenta entró.'),
  fecha,
  descripcion: descripcionOpcional,
  nota,
});

export const esquemaDeTransferencia = z
  .object({
    monto: montoPositivo,
    origenId: elegido('Elige de qué cuenta sale.'),
    destinoId: elegido('Elige a qué cuenta llega.'),
    fecha,
    descripcion: descripcionOpcional,
    nota,
  })
  .refine((datos) => datos.origenId !== datos.destinoId, { path: ['destinoId'], error: 'Elige una cuenta distinta a la de origen.' });

export const esquemaDePrestamo = z
  .object({
    direccion: z.enum(['yo_preste', 'me_prestaron'], { error: 'Elige si prestaste o te prestaron.' }),
    monto: montoPositivo,
    personaId: elegido('Elige a la persona.'),
    cuentaId: elegido('Elige la cuenta.'),
    sobreId: z.string().default(''),
    conTarjeta: z.string().default(''),
    fecha,
    descripcion: descripcionOpcional,
    nota,
  })
  .refine((datos) => datos.direccion === 'me_prestaron' || datos.conTarjeta === 'si' || datos.sobreId !== '', { path: ['sobreId'], error: 'Elige de qué sobre sale.' });

export type IngresoCapturado = z.output<typeof esquemaDeIngreso>;
export type TransferenciaCapturada = z.output<typeof esquemaDeTransferencia>;
export type PrestamoCapturado = z.output<typeof esquemaDePrestamo>;

export function dentroDelPeriodo(periodo: { readonly inicia: string; readonly termina: string }, dia: string): boolean {
  return dia >= periodo.inicia && dia <= periodo.termina;
}
