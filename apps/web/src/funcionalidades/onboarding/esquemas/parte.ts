import { z } from 'zod';
import { elegido, montoOpcional, nota } from '@/compartido/formularios/campos';

const sobreId = elegido('Elige de qué sobre sale.');

export const esquemaDeParte = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('gasto'),
    monto: montoOpcional,
    sobreId,
    categoriaId: z
      .string()
      .default('')
      .transform((id) => (id === '' ? null : id)),
    nota,
  }),
  z.object({ tipo: z.literal('prestamo'), monto: montoOpcional, sobreId, personaId: elegido('Elige quién te debe.'), nota }),
]);

export const esquemaDePrestamoSinSobre = z.object({
  tipo: z.literal('prestamo'),
  monto: montoOpcional,
  sobreId: z
    .string()
    .default('')
    .transform(() => ''),
  personaId: elegido('Elige quién te debe.'),
  nota,
});

export type ParteCapturada = z.output<typeof esquemaDeParte>;
