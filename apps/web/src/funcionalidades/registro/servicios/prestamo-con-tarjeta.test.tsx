import { centavos } from '@presupuestos/dominio/dinero';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HojaDeParte } from '@/funcionalidades/onboarding/componentes/hoja-de-parte';
import type { BorradorDePago, ParteBorrador } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';
import type { CatalogoDelPago } from '@/funcionalidades/onboarding/servicios/catalogo-del-pago';
import { pedidoDeGasto, pedidoDePrestamo } from './pedidos-de-registro';
import { problemasDelGasto } from './problemas-del-gasto';

const CATALOGO: CatalogoDelPago = {
  tarjetas: ['c-nu'],
  cuentas: [
    { valor: 'c-bbva', titulo: 'BBVA débito', detalle: 'Tienes $8,200' },
    { valor: 'c-nu', titulo: 'Nu', detalle: 'Tarjeta de crédito' },
  ],
  sobresParaGastar: [{ valor: 's-salidas', titulo: 'Salidas', detalle: 'Libres $500' }],
  sobresParaPrestar: [
    { valor: 's-pr', titulo: 'Por repartir', detalle: 'Hay $1,200' },
    { valor: 's-salidas', titulo: 'Salidas', detalle: 'Libres $500' },
  ],
  personas: [{ valor: 'p-wendy', titulo: 'Wendy', detalle: 'Están a mano' }],
  categorias: [],
};

const prestamo: ParteBorrador = { tipo: 'prestamo', monto: centavos(30000n), sobreId: '', personaId: 'p-wendy', nota: '' };
const mia: ParteBorrador = { tipo: 'gasto', monto: centavos(20000n), sobreId: 's-salidas', categoriaId: null, nota: '' };

function borrador(cuentaId: string, partes: readonly ParteBorrador[]): BorradorDePago {
  return { total: centavos(50000n), cuentaId, fecha: '2026-12-20', descripcion: 'Cine', partes };
}

describe('Prestar con tarjeta de crédito', () => {
  it('el préstamo con tarjeta se manda sin sobre, y con débito lleva su sobre', () => {
    const comunes = { direccion: 'yo_preste' as const, personaId: 'p-wendy', monto: centavos(30000n), fecha: '2026-12-20', descripcion: 'Papas', nota: '' };
    expect(pedidoDePrestamo({ ...comunes, cuentaId: 'c-nu', sobreId: '' }).cuerpo).not.toHaveProperty('sobreOrigenId');
    expect(pedidoDePrestamo({ ...comunes, cuentaId: 'c-bbva', sobreId: 's-pr' }).cuerpo).toMatchObject({ sobreOrigenId: 's-pr' });
  });

  it('en un gasto con tarjeta, la parte que te deben no pide sobre, pero tu parte sí', () => {
    expect(problemasDelGasto(borrador('c-nu', [prestamo, mia]), CATALOGO.tarjetas)).toEqual([]);
    expect(problemasDelGasto(borrador('c-bbva', [prestamo, mia]), CATALOGO.tarjetas)).toContain('Elige de qué sobre sale.');
    expect(problemasDelGasto(borrador('c-nu', [prestamo, { ...mia, sobreId: '' }]), CATALOGO.tarjetas)).toContain('Elige de qué sobre sale.');
  });

  it('en un gasto con tarjeta, la parte que te deben se manda sin sobre aunque antes tuviera uno', () => {
    const pedido = pedidoDeGasto(borrador('c-nu', [{ ...prestamo, sobreId: 's-pr' }, mia]), CATALOGO.tarjetas);
    const partes = pedido.cuerpo.partes as readonly Record<string, unknown>[];
    expect(partes[0]).not.toHaveProperty('sobreId');
    expect(partes[1]).toMatchObject({ tipo: 'gasto', sobreId: 's-salidas' });
  });

  it('la hoja de parte con tarjeta no enseña sobres en "Me la deben" y lo explica', async () => {
    const alGuardar = vi.fn();
    render(
      <HojaDeParte
        modo="real"
        conTarjeta
        parte={null}
        catalogo={CATALOGO}
        loQueFalta={centavos(50000n)}
        puedeLlevarseElResto
        puedeQuitarse={false}
        nombresUsados={[]}
        alAgregarPersona={vi.fn()}
        alGuardar={alGuardar}
        alQuitar={vi.fn()}
        alCerrar={vi.fn()}
      />,
    );
    const usuario = userEvent.setup();
    expect(screen.getByRole('group', { name: '¿De qué sobre sale?' })).toBeDefined();
    await usuario.click(screen.getByRole('radio', { name: 'Me la deben' }));
    expect(screen.queryByRole('group', { name: '¿De qué sobre sale?' })).toBeNull();
    expect(screen.getByText('Se suma a lo que debes de la tarjeta; no sale de ningún sobre.')).toBeDefined();
    await usuario.click(screen.getByRole('radio', { name: /Wendy/ }));
    await usuario.type(screen.getByRole('textbox', { name: '¿Cuánto te debe de esto?' }), '300');
    await usuario.click(screen.getByRole('button', { name: 'Agregar parte' }));
    expect(alGuardar).toHaveBeenCalledWith({ tipo: 'prestamo', monto: 30000n, sobreId: '', personaId: 'p-wendy', nota: '' });
  });
});
