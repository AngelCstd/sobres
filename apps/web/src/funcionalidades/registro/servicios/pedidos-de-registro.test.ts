import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { borradorNuevo, RESTO } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';
import { descripcionODefecto, pedidoDeGasto, pedidoDeIngreso, pedidoDePrestamo, pedidoDeTransferencia } from './pedidos-de-registro';

const comunes = { monto: centavos(250000n), fecha: '2026-12-16', descripcion: 'Renta', nota: '' };

describe('pedidos del registro', () => {
  it('un gasto en partes va a /pagos con montos en texto y la parte con el resto calculada', () => {
    const borrador = {
      ...borradorNuevo(
        { total: centavos(90000n), cuentaId: 'c-bbva', fecha: '2026-12-16', descripcion: ' Súper ', },
        { tipo: 'gasto', monto: centavos(60000n), sobreId: 's-desp', categoriaId: 'k-super', nota: '' },
      ),
    };
    const pedido = pedidoDeGasto({ ...borrador, partes: [...borrador.partes, { tipo: 'prestamo', monto: RESTO, sobreId: 's-pr', personaId: 'c-ian', nota: 'Me paga' }] });
    expect(pedido.tipo).toBe('gasto');
    expect(pedido.cuerpo).toEqual({
      cuentaOrigenId: 'c-bbva',
      montoCentavos: '90000',
      fecha: '2026-12-16',
      descripcion: 'Súper',
      notas: null,
      partes: [
        { tipo: 'gasto', montoCentavos: '60000', sobreId: 's-desp', categoriaId: 'k-super', notas: null },
        { tipo: 'prestamo', montoCentavos: '30000', sobreId: 's-pr', cuentaPersonaId: 'c-ian', notas: 'Me paga' },
      ],
    });
  });

  it('una parte sin categoría no manda categoriaId', () => {
    const pedido = pedidoDeGasto(
      borradorNuevo({ total: centavos(1000n), cuentaId: 'c', fecha: '2026-12-16', descripcion: 'x' }, { tipo: 'gasto', monto: RESTO, sobreId: 's', categoriaId: null, nota: '' }),
    );
    expect(pedido.cuerpo.partes).toEqual([{ tipo: 'gasto', montoCentavos: '1000', sobreId: 's', notas: null }]);
  });

  it('ingreso y transferencia usan los nombres de campo del back y dejan el faltante a Por repartir', () => {
    expect(pedidoDeIngreso({ ...comunes, fuenteId: 'f', cuentaId: 'c' }).cuerpo).toMatchObject({ fuenteId: 'f', cuentaDestinoId: 'c', montoCentavos: '250000' });
    expect(pedidoDeTransferencia({ ...comunes, origenId: 'a', destinoId: 'b' }).cuerpo).toMatchObject({
      cuentaOrigenId: 'a',
      cuentaDestinoId: 'b',
      sobreDelFaltanteId: null,
    });
  });

  it('yo presté va a /prestamos con sobre; me prestaron va a /deudas sin sobre', () => {
    const base = { ...comunes, personaId: 'c-ian', cuentaId: 'c-bbva', sobreId: 's-desp' };
    const preste = pedidoDePrestamo({ ...base, direccion: 'yo_preste' });
    const meprestaron = pedidoDePrestamo({ ...base, direccion: 'me_prestaron' });
    expect(preste).toMatchObject({ tipo: 'prestamo', cuerpo: { cuentaOrigenId: 'c-bbva', sobreOrigenId: 's-desp', cuentaPersonaId: 'c-ian' } });
    expect(meprestaron).toMatchObject({ tipo: 'deuda', cuerpo: { cuentaEfectivoId: 'c-bbva', cuentaPersonaId: 'c-ian' } });
    expect(meprestaron.cuerpo).not.toHaveProperty('sobreOrigenId');
  });

  it('la descripción vacía toma la sugerida', () => {
    expect(descripcionODefecto('  ', 'Sueldo')).toBe('Sueldo');
    expect(descripcionODefecto(' Bono ', 'Sueldo')).toBe('Bono');
  });
});
