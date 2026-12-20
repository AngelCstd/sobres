import type { BorradorDePago } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';

type Comunes = { readonly fecha: string; readonly monto: string; readonly descripcion: string; readonly nota: string };

export type InicialDelRegistro =
  | { readonly formulario: 'gasto'; readonly fecha: string; readonly borrador: BorradorDePago }
  | (Comunes & { readonly formulario: 'ingreso'; readonly fuenteId: string; readonly cuentaId: string })
  | (Comunes & { readonly formulario: 'transferencia'; readonly origenId: string; readonly destinoId: string })
  | (Comunes & { readonly formulario: 'prestamo'; readonly direccion: 'yo_preste' | 'me_prestaron'; readonly personaId: string; readonly cuentaId: string; readonly sobreId: string });

export type InicialDe<F extends InicialDelRegistro['formulario']> = Extract<InicialDelRegistro, { readonly formulario: F }>;
