import { pasarAMiCuenta } from '@/funcionalidades/onboarding/acciones/pasar-a-mi-cuenta';
import { saltarTutorial } from '@/funcionalidades/onboarding/acciones/saltar-tutorial';
import { OnboardingGuardado } from '@/funcionalidades/onboarding/componentes/onboarding-guardado';
import { hoyComoFecha, mesDe } from '@/funcionalidades/onboarding/esquemas/periodo';

export default function PaginaDeBienvenida() {
  const hoy = new Date();
  return <OnboardingGuardado periodoSugerido={mesDe(hoy)} hoy={hoyComoFecha(hoy)} pasar={pasarAMiCuenta} saltar={saltarTutorial} />;
}
