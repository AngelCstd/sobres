import { useRouter } from 'next/navigation';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

export function useVolver() {
  const router = useRouter();
  return () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(RUTAS.inicio);
  };
}
