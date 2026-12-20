import { z } from 'zod';

export const esquemaDeCredenciales = z.object({
  correo: z.string({ error: 'Escribe tu correo.' }).trim().toLowerCase().pipe(z.email({ error: 'Escribe un correo válido.' })),
  contrasena: z.string({ error: 'Escribe tu contraseña.' }).min(1, { error: 'Escribe tu contraseña.' }),
});

export type Credenciales = z.infer<typeof esquemaDeCredenciales>;
