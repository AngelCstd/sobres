import { centavos } from '@presupuestos/dominio/dinero';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AvisoDeListo } from '@/funcionalidades/registro/componentes/aviso-de-listo';
import { ProveedorDelAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import { type AccionesRapidas, ProveedorDeHojasRapidas } from '../hooks/acciones-rapidas';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { AccionesDeLaCuenta } from './acciones-de-la-cuenta';

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));

const DATOS: DatosRapidos = {
  cuentas: [
    { valor: 'c-bbva', titulo: 'BBVA débito', detalle: '$13,300' },
    { valor: 'c-efe', titulo: 'Efectivo', detalle: '$800' },
  ],
  sobres: [
    { valor: 's-repartir', titulo: 'Por repartir', icono: '💵', detalle: 'Tienes $1,850', libre: centavos(185000n) },
    { valor: 's-salidas', titulo: 'Salidas', icono: '🍕', detalle: 'Libres $80', libre: centavos(8000n) },
  ],
  tarjetas: { 't-azul': { debes: centavos(485000n), delCorte: centavos(420000n), fechaLimite: '2026-12-23', apartado: centavos(380000n), pagoId: 's-pago-azul' } },
};

beforeEach(() => {
  vi.clearAllMocks();
});

function pintar(contenido: ReactNode, cambios: Partial<AccionesRapidas> = {}) {
  const acciones = {
    registrar: vi.fn<AccionesRapidas['registrar']>(() => Promise.resolve({ tipo: 'listo' as const, transaccionId: 't-nuevo' })),
    nuevaClave: vi.fn(() => 'k1'),
    ...cambios,
  };
  const deshacer = vi.fn(() => Promise.resolve({ tipo: 'listo' as const }));
  render(
    <ProveedorDelAvisoDeListo deshacer={deshacer}>
      <ProveedorDeHojasRapidas acciones={acciones}>{contenido}</ProveedorDeHojasRapidas>
      <AvisoDeListo />
    </ProveedorDelAvisoDeListo>,
  );
  return { acciones, usuario: userEvent.setup() };
}

async function elegir(usuario: ReturnType<typeof userEvent.setup>, etiqueta: RegExp, opcion: RegExp) {
  await usuario.click(screen.getByRole('button', { name: etiqueta }));
  const hojas = screen.getAllByRole('dialog');
  const lista = hojas.at(-1);
  if (lista === undefined) {
    throw new Error('No se abrió la lista de opciones');
  }
  await usuario.click(within(lista).getByRole('button', { name: opcion }));
}

describe('Hojas rápidas', () => {
  it('a una persona que le debes: "Le pagué" propone todo lo que le debes y no deja guardar sin cuenta ni sobre', async () => {
    const registrar = vi.fn<AccionesRapidas['registrar']>(() => Promise.resolve({ tipo: 'listo' as const, transaccionId: 't-nuevo' }));
    const { usuario } = pintar(<AccionesDeLaCuenta cuenta={{ id: 'p-ian', nombre: 'Ian', tipo: 'persona', saldo: centavos(-30000n) }} datos={DATOS} />, { registrar });
    await usuario.click(screen.getByRole('button', { name: 'Le pagué' }));
    const hoja = screen.getByRole('dialog', { name: 'Le pagaste a Ian' });
    expect(within(hoja).getByRole<HTMLInputElement>('textbox', { name: '¿Cuánto le pagaste?' }).value).toBe('300.00');
    expect(within(hoja).getByRole('button', { name: 'Registrar pago' }).hasAttribute('disabled')).toBe(true);
    await elegir(usuario, /¿De qué cuenta salió\?/, /Efectivo/);
    await elegir(usuario, /¿De qué sobre\?/, /Por repartir/);
    await usuario.click(within(screen.getByRole('dialog', { name: 'Le pagaste a Ian' })).getByRole('button', { name: 'Registrar pago' }));
    expect(registrar.mock.calls[0]).toMatchObject([{ tipo: 'pago_deuda', cuerpo: { cuentaEfectivoId: 'c-efe', sobreOrigenId: 's-repartir', montoCentavos: '30000' } }, 'k1']);
    expect(await screen.findByText('Listo, le pagaste $300 a Ian')).toBeDefined();
  });

  it('a una persona que te debe: "Me pagó" con "Una parte" deja escribir el monto y avisa si es más de lo que debe', async () => {
    const { usuario } = pintar(<AccionesDeLaCuenta cuenta={{ id: 'p-sofi', nombre: 'Sofi', tipo: 'persona', saldo: centavos(45000n) }} datos={DATOS} />);
    await usuario.click(screen.getByRole('button', { name: 'Me pagó' }));
    await usuario.click(screen.getByRole('radio', { name: 'Una parte' }));
    const monto = screen.getByRole('textbox', { name: '¿Cuánto te pagó?' });
    await usuario.type(monto, '500');
    expect(screen.getByText('Es más de los $450 pendientes.')).toBeDefined();
  });

  it('la tarjeta enseña lo apartado, ofrece apartar lo que falta y pagar lo del corte', async () => {
    const { usuario } = pintar(<AccionesDeLaCuenta cuenta={{ id: 't-azul', nombre: 'Azul', tipo: 'tarjeta', saldo: centavos(-485000n) }} datos={DATOS} />);
    expect(within(screen.getByRole('region', { name: 'Apartado para pagar' })).getByText('$3,800 de $4,200')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Pagar tarjeta' }));
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '¿Cuánto pagas?' }).value).toBe('4,200.00');
    expect(screen.getByText('Tienes $3,800 apartado para esta tarjeta. Los otros $400 salen de lo que tienes sin sobre.')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Pagar $4,200' })).toBeDefined();
  });

  it('apartar para la tarjeta mueve lo que falta desde el sobre elegido al sobre de pago', async () => {
    const { acciones, usuario } = pintar(<AccionesDeLaCuenta cuenta={{ id: 't-azul', nombre: 'Azul', tipo: 'tarjeta', saldo: centavos(-485000n) }} datos={DATOS} />);
    await usuario.click(screen.getByRole('button', { name: 'Apartar $400' }));
    await elegir(usuario, /Sale de/, /Por repartir/);
    await usuario.click(within(screen.getByRole('dialog', { name: 'Apartar para Azul' })).getByRole('button', { name: 'Apartar $400' }));
    expect(acciones.registrar).toHaveBeenCalledWith({ tipo: 'apartar', cuerpo: { sobreOrigenId: 's-repartir', sobreDestinoId: 's-pago-azul', montoCentavos: '40000', fecha: null } }, 'k1');
  });

  it('ajustar saldo enseña la diferencia y, si falta dinero, pregunta de qué sobre sale', async () => {
    const { acciones, usuario } = pintar(<AccionesDeLaCuenta cuenta={{ id: 'c-bbva', nombre: 'BBVA débito', tipo: 'efectivo', saldo: centavos(1250000n) }} datos={DATOS} />);
    await usuario.click(screen.getByRole('button', { name: 'Ajustar saldo' }));
    await usuario.type(screen.getByRole('textbox', { name: '¿Cuánto tienes en realidad?' }), '12000');
    expect(screen.getByText('−$500')).toBeDefined();
    expect(screen.getByRole('button', { name: /¿De qué sobre salen los \$500\?/ })).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Ajustar a $12,000' }));
    expect(acciones.registrar).toHaveBeenCalledWith({ tipo: 'ajuste', cuerpo: { cuentaId: 'c-bbva', saldoRealCentavos: '1200000', sobreId: null, notas: null } }, 'k1');
  });

  it('si el back falla, la hoja enseña el mensaje y el botón cambia a "Intentar otra vez"', async () => {
    const { usuario } = pintar(<AccionesDeLaCuenta cuenta={{ id: 'p-sofi', nombre: 'Sofi', tipo: 'persona', saldo: centavos(45000n) }} datos={DATOS} />, {
      registrar: vi.fn<AccionesRapidas['registrar']>(() => Promise.resolve({ tipo: 'error' as const, mensaje: 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.' })),
    });
    await usuario.click(screen.getByRole('button', { name: 'Me pagó' }));
    await elegir(usuario, /¿A qué cuenta entró\?/, /BBVA débito/);
    await usuario.click(screen.getByRole('button', { name: 'Registrar pago' }));
    expect(await screen.findByText('No pudimos conectar con el servidor. Revisa tu internet e inténtalo otra vez.')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Intentar otra vez' })).toBeDefined();
  });

  it('sin datos del periodo no enseña botones rápidos', () => {
    const { container } = render(<AccionesDeLaCuenta cuenta={{ id: 'c-bbva', nombre: 'BBVA débito', tipo: 'efectivo', saldo: centavos(0n) }} datos={null} />);
    expect(container.textContent).toBe('');
  });
});
