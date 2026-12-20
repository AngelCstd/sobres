import { type BorradorDePago, problemasDelBorrador } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';

const SIN_DESCRIPCION = 'Escribe qué fue.';

const EN_EL_GASTO_REAL: Readonly<Record<string, string>> = {
  'Elige de qué sobre sale cada parte.': 'Elige de qué sobre sale.',
};

export function problemasDelGasto(borrador: BorradorDePago, tarjetas: readonly string[] = []): readonly string[] {
  return problemasDelBorrador(borrador, tarjetas).flatMap((problema) => (problema === SIN_DESCRIPCION ? [] : [EN_EL_GASTO_REAL[problema] ?? problema]));
}
