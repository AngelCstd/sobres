import { useSesion } from '@/compartido/sesion/contexto-de-sesion';
import { useEnCliente } from '@/funcionalidades/onboarding/hooks/use-onboarding-guardado';
import { leerAvanceGuardado } from './use-avance-del-cierre';

export function useCierreGuardado(): number | null {
  const { usuarioId } = useSesion();
  const enCliente = useEnCliente();
  return enCliente ? (leerAvanceGuardado(usuarioId, null)?.paso ?? null) : null;
}
