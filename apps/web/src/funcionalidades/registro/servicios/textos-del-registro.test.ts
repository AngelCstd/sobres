import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { nombreYDetalle, nombreYSaldo, sinSobreDespues, textoDelBotonDePasar } from './textos-del-registro';

describe('textos del registro', () => {
  it('una cuenta se muestra con su saldo y su emoji si lo tiene', () => {
    expect(nombreYSaldo({ titulo: 'BBVA débito', saldo: '$13,300' })).toBe('BBVA débito · $13,300');
    expect(nombreYSaldo({ titulo: 'Ian', icono: '🧑' })).toBe('🧑 Ian');
  });

  it('un sobre se muestra con lo que le queda en minúscula, como en el diseño', () => {
    expect(nombreYDetalle({ titulo: 'Comida', detalle: 'Libres $1,000', icono: '🍜' })).toBe('🍜 Comida · libres $1,000');
  });

  it('el botón de pasar dice cuánto en cuanto hay un monto válido', () => {
    expect(textoDelBotonDePasar(null)).toBe('Pasar dinero');
    expect(textoDelBotonDePasar(centavos(200000n))).toBe('Pasar $2,000');
  });

  it('lo que queda sin sobre después del ingreso suma lo que entró a lo que ya había', () => {
    expect(sinSobreDespues(centavos(185000n), centavos(1500000n))).toBe('$16,850');
    expect(sinSobreDespues(null, centavos(1500000n))).toBeNull();
  });
});
