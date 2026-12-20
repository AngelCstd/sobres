import { centavos } from '@presupuestos/dominio/dinero';
import { useEffect, useReducer } from 'react';
import type { CategoriaCapturada } from '../esquemas/categoria';
import type { CuentaCapturada } from '../esquemas/cuenta';
import type { PrestamoCapturado } from '../esquemas/prestamo';
import type { SobreCapturado } from '../esquemas/sobre';
import { idAleatorio } from '@/compartido/ids';
import { aPagoDemo, type BorradorDePago } from '../servicios/borrador-de-pago';
import {
  avanzarOnboarding,
  ESTADO_INICIAL_DE_ONBOARDING,
  type EstadoDeOnboarding,
  type PeriodoDemo,
  puedeContinuar,
} from '../servicios/onboarding';

export function useOnboarding(
  estadoInicial: EstadoDeOnboarding = ESTADO_INICIAL_DE_ONBOARDING,
  crearId: () => string = idAleatorio,
  alCambiar?: (estado: EstadoDeOnboarding) => void,
) {
  const [estado, despachar] = useReducer(avanzarOnboarding, estadoInicial);
  useEffect(() => {
    alCambiar?.(estado);
  }, [estado, alCambiar]);
  return {
    estado,
    puedeContinuar: puedeContinuar(estado),
    empezar: () => {
      despachar({ tipo: 'empezar' });
    },
    guardarPeriodo: (periodo: PeriodoDemo) => {
      despachar({ tipo: 'guardarPeriodo', periodo });
    },
    agregarCuenta: (cuenta: CuentaCapturada) => {
      despachar({ tipo: 'agregarCuenta', cuenta: { ...cuenta, id: crearId() } });
    },
    agregarPersona: (nombre: string) => {
      despachar({ tipo: 'agregarCuenta', cuenta: { id: crearId(), tipo: 'persona', nombre, meDebe: centavos(0n) } });
    },
    agregarSobre: (sobre: SobreCapturado) => {
      despachar({ tipo: 'agregarSobre', sobre: { ...sobre, id: crearId() } });
    },
    agregarCategoria: (categoria: CategoriaCapturada) => {
      despachar({ tipo: 'agregarCategoria', categoria: { ...categoria, id: crearId() } });
    },
    registrarGasto: (borrador: BorradorDePago) => {
      despachar({ tipo: 'registrarPago', pago: aPagoDemo(borrador, crearId()) });
    },
    registrarPrestamo: (prestamo: PrestamoCapturado) => {
      despachar({
        tipo: 'registrarPago',
        pago: {
          id: crearId(),
          cuentaId: prestamo.cuentaId,
          descripcion: prestamo.descripcion,
          fecha: prestamo.fecha,
          partes: [{ tipo: 'prestamo', monto: prestamo.monto, sobreId: prestamo.sobreId, personaId: prestamo.personaId, nota: prestamo.nota }],
        },
      });
    },
    continuar: () => {
      despachar({ tipo: 'continuar' });
    },
    regresar: () => {
      despachar({ tipo: 'regresar' });
    },
    reiniciar: () => {
      despachar({ tipo: 'reiniciar' });
    },
  };
}
