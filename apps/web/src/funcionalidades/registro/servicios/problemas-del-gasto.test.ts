import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { borradorNuevo, RESTO } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';
import { problemasDelGasto } from './problemas-del-gasto';

describe('problemasDelGasto', () => {
  it('en el gasto real la descripción es opcional y los errores usan los textos del diseño', () => {
    const vacio = borradorNuevo(
      { total: centavos(0n), cuentaId: '', fecha: '2026-12-16', descripcion: '' },
      { tipo: 'gasto', monto: RESTO, sobreId: '', categoriaId: null, nota: '' },
    );
    expect(problemasDelGasto(vacio)).toEqual(['Escribe cuánto gastaste.', 'Elige con qué pagaste.', 'Elige de qué sobre sale.']);
  });
});
