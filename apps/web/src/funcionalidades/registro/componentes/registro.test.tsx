import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type AccionesDelRegistro, ProveedorDelRegistro } from '../hooks/acciones-del-registro';
import { ProveedorDelAvisoDeListo } from '../hooks/aviso-de-listo';
import { leerCatalogo } from '../servicios/catalogo-de-registro';
import { apiDePrueba } from '../servicios/catalogo-de-prueba';
import type { ResultadoDelRegistro } from '../servicios/resultado-del-registro';
import { AvisoDeListo } from './aviso-de-listo';
import { EleccionDeRegistro } from './eleccion-de-registro';
import { type FormularioDelRegistro, Registro } from './registro';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };

vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  vi.clearAllMocks();
});

async function pintar(formulario: FormularioDelRegistro, resultado: ResultadoDelRegistro = { tipo: 'listo', transaccionId: 't1' }) {
  const lectura = await leerCatalogo(apiDePrueba().enviar);
  if (lectura.tipo !== 'listo') {
    throw new TypeError(lectura.tipo);
  }
  const acciones = {
    registrar: vi.fn<AccionesDelRegistro['registrar']>(() => Promise.resolve(resultado)),
    deshacer: vi.fn<AccionesDelRegistro['deshacer']>(() => Promise.resolve({ tipo: 'listo' as const })),
    crearCuenta: vi.fn<AccionesDelRegistro['crearCuenta']>(() => Promise.resolve({ tipo: 'listo' as const, id: 'c-nueva' })),
    nuevaClave: vi.fn(() => 'clave-1'),
  };
  render(
    <ProveedorDelAvisoDeListo deshacer={acciones.deshacer}>
      <ProveedorDelRegistro acciones={acciones}>
        <Registro formulario={formulario} catalogo={lectura.catalogo} />
      </ProveedorDelRegistro>
      <AvisoDeListo />
    </ProveedorDelAvisoDeListo>,
  );
  return { acciones, usuario: userEvent.setup() };
}

async function elegir(usuario: ReturnType<typeof userEvent.setup>, campo: RegExp, opcion: RegExp) {
  await usuario.click(screen.getByRole('button', { name: campo }));
  await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: opcion }));
}

describe('Registro', () => {
  it('la pantalla de respaldo /registrar lleva a las mismas cinco opciones que la hoja del +', () => {
    render(<EleccionDeRegistro />);
    const destinos = screen.getAllByRole('link').map((enlace) => enlace.getAttribute('href'));
    expect(destinos).toEqual(['/', '/registrar/gasto', '/registrar/ingreso', '/registrar/pasar', '/registrar/prestamo', '/sobres/mover']);
  });

  it('cada formulario tiene arriba Cerrar, su título y la fecha en Hoy; Cerrar regresa a donde estabas', async () => {
    const { usuario } = await pintar('prestamo');
    expect(screen.getByRole('heading', { name: 'Préstamo' })).toBeDefined();
    expect(screen.getByLabelText('Fecha: Hoy')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(router.back.mock.calls.length + router.replace.mock.calls.length).toBe(1);
  });

  it('ingreso: nada viene elegido, guarda con la clave y ofrece repartir lo que quedó sin sobre', async () => {
    const { acciones, usuario } = await pintar('ingreso');
    expect(screen.getAllByText('Elegir…')).toHaveLength(2);
    await usuario.type(screen.getByLabelText('¿Cuánto te llegó?'), '12,500');
    await elegir(usuario, /¿De dónde vino\?/, /Sueldo/);
    await elegir(usuario, /¿A qué cuenta entró\?/, /BBVA débito/);
    await usuario.click(screen.getByRole('button', { name: 'Guardar ingreso' }));
    expect(acciones.registrar.mock.calls[0]).toMatchObject([
      { tipo: 'ingreso', cuerpo: { fuenteId: 'c-sueldo', cuentaDestinoId: 'c-bbva', montoCentavos: '1250000', descripcion: 'Sueldo', fecha: '2026-12-16' } },
      'clave-1',
    ]);
    const hoja = await screen.findByRole('dialog', { name: 'Guardamos tu ingreso' });
    expect(within(hoja).getByText('Entraron $12,500 a BBVA débito.')).toBeDefined();
    expect(hoja.textContent).toContain('Ahora tienes $13,700 sin sobre');
    expect(within(hoja).getByRole('link', { name: 'Repartir ahora' }).getAttribute('href')).toBe('/repartir');
  });

  it('ingreso: Después regresa a donde estabas con el aviso de Listo, y Deshacer lo revierte', async () => {
    const { acciones, usuario } = await pintar('ingreso');
    await usuario.type(screen.getByLabelText('¿Cuánto te llegó?'), '500');
    await elegir(usuario, /¿De dónde vino\?/, /Sueldo/);
    await elegir(usuario, /¿A qué cuenta entró\?/, /BBVA débito/);
    await usuario.click(screen.getByRole('button', { name: 'Guardar ingreso' }));
    await usuario.click(await screen.findByRole('button', { name: 'Después' }));
    expect(router.back.mock.calls.length + router.replace.mock.calls.length).toBe(1);
    expect(screen.getByText('Listo, entraron $500')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(acciones.deshacer).toHaveBeenCalledWith('t1');
    expect(await screen.findByText('Lo deshicimos. No quedó nada registrado.')).toBeDefined();
  });

  it('ingreso sin llenar marca cada campo y no manda nada', async () => {
    const { acciones, usuario } = await pintar('ingreso');
    await usuario.click(screen.getByRole('button', { name: 'Guardar ingreso' }));
    expect(screen.getByText('Escribe cuánto fue.')).toBeDefined();
    expect(screen.getByText('Elige de dónde te llegó.')).toBeDefined();
    expect(screen.getByText('Elige a qué cuenta entró.')).toBeDefined();
    expect(acciones.registrar).not.toHaveBeenCalled();
  });

  it('la fecha se cambia desde la pastilla y viaja en el pedido', async () => {
    const { acciones, usuario } = await pintar('transferencia');
    fireEvent.change(screen.getByLabelText('Fecha: Hoy'), { target: { value: '2026-12-15' } });
    expect(screen.getByLabelText('Fecha: Ayer')).toBeDefined();
    await usuario.type(screen.getByLabelText('¿Cuánto pasas?'), '500');
    await elegir(usuario, /Sale de/, /BBVA débito/);
    await elegir(usuario, /Entra a/, /Azul/);
    await usuario.click(screen.getByRole('button', { name: 'Pasar $500' }));
    expect(acciones.registrar.mock.calls[0]).toMatchObject([{ tipo: 'transferencia', cuerpo: { fecha: '2026-12-15' } }, 'clave-1']);
  });

  it('pasar entre cuentas: muestra el saldo de cada cuenta, el botón dice cuánto y se pueden invertir', async () => {
    const { acciones, usuario } = await pintar('transferencia');
    await usuario.type(screen.getByLabelText('¿Cuánto pasas?'), '2,000');
    await elegir(usuario, /Sale de/, /BBVA débito/);
    await elegir(usuario, /Entra a/, /Azul/);
    expect(screen.getByText('BBVA débito · $8,200')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Invertir las cuentas' }));
    await usuario.click(screen.getByRole('button', { name: 'Pasar $2,000' }));
    expect(acciones.registrar.mock.calls[0]).toMatchObject([{ cuerpo: { cuentaOrigenId: 'c-azul', cuentaDestinoId: 'c-bbva', montoCentavos: '200000' } }, 'clave-1']);
    expect(screen.getByText('Listo, pasaste $2,000')).toBeDefined();
  });

  it('si el periodo ya terminó, pide cerrarlo con un botón al cierre', async () => {
    const { usuario } = await pintar('transferencia', { tipo: 'periodo_terminado' });
    await usuario.type(screen.getByLabelText('¿Cuánto pasas?'), '500');
    await elegir(usuario, /Sale de/, /BBVA débito/);
    await elegir(usuario, /Entra a/, /Azul/);
    await usuario.click(screen.getByRole('button', { name: 'Pasar $500' }));
    expect(await screen.findByText('Tu periodo terminó, ciérralo para seguir')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Cerrar periodo' }).getAttribute('href')).toBe('/periodo/cerrar');
  });

  it('si el back falla enseña el mensaje y el botón cambia a Intentar otra vez', async () => {
    const { usuario } = await pintar('transferencia', { tipo: 'error', mensaje: 'No se puede pasar dinero entre esas cuentas.' });
    await usuario.type(screen.getByLabelText('¿Cuánto pasas?'), '500');
    await elegir(usuario, /Sale de/, /BBVA débito/);
    await elegir(usuario, /Entra a/, /Azul/);
    await usuario.click(screen.getByRole('button', { name: 'Pasar $500' }));
    expect(await screen.findByText('No se puede pasar dinero entre esas cuentas.')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Intentar otra vez' })).toBeDefined();
  });

  it('préstamo: me prestaron no pide sobre y una persona nueva se crea desde la hoja de ¿Quién te prestó?', async () => {
    const { acciones, usuario } = await pintar('prestamo');
    await usuario.click(screen.getByRole('radio', { name: 'Me prestaron' }));
    expect(screen.queryByText('¿De qué sobre?')).toBeNull();
    await usuario.type(screen.getByLabelText('¿Cuánto?'), '2,000');
    await usuario.click(screen.getByRole('button', { name: /¿Quién te prestó\?/ }));
    await usuario.click(screen.getByRole('button', { name: '+ Nueva persona' }));
    await usuario.type(screen.getByLabelText('Nombre'), 'Sofi');
    await usuario.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(acciones.crearCuenta).toHaveBeenCalledWith('Sofi', 'persona');
    expect(await screen.findByText('Sofi')).toBeDefined();
    await elegir(usuario, /¿A qué cuenta entró\?/, /BBVA débito/);
    await usuario.click(screen.getByRole('button', { name: 'Registrar préstamo' }));
    expect(acciones.registrar.mock.calls[0]).toMatchObject([
      { tipo: 'deuda', cuerpo: { cuentaPersonaId: 'c-nueva', cuentaEfectivoId: 'c-bbva', descripcion: 'Préstamo de Sofi' } },
      'clave-1',
    ]);
  });

  it('préstamo: la hoja de a quién le prestaste enseña cuánto debe cada quien y el sobre explica a dónde regresa', async () => {
    const { usuario } = await pintar('prestamo');
    expect(screen.getByText('Cuando te pague, entra a Por repartir.')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: /¿A quién\?/ }));
    const hoja = screen.getByRole('dialog', { name: '¿A quién le prestaste?' });
    expect(within(hoja).getByText('Te debe $450')).toBeDefined();
  });

  it('préstamo: yo presté con tarjeta de crédito no pide sobre ni lo manda, y con débito sí lo vuelve a pedir', async () => {
    const { acciones, usuario } = await pintar('prestamo');
    await usuario.click(screen.getByRole('radio', { name: 'Yo presté' }));
    await usuario.type(screen.getByLabelText('¿Cuánto?'), '120');
    await elegir(usuario, /¿A quién\?/, /Ian/);
    await elegir(usuario, /¿De qué cuenta salió\?/, /Azul/);
    expect(screen.getByText('Se suma a lo que debes de la tarjeta; no sale de ningún sobre.')).toBeDefined();
    expect(screen.queryByRole('button', { name: /¿De qué sobre\?/ })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Registrar préstamo' }));
    const pedido = acciones.registrar.mock.calls[0]?.[0];
    expect(pedido).toMatchObject({ tipo: 'prestamo', cuerpo: { cuentaOrigenId: 'c-azul', cuentaPersonaId: 'c-ian', montoCentavos: '12000' } });
    expect(pedido).not.toHaveProperty('cuerpo.sobreOrigenId');
    await elegir(usuario, /¿De qué cuenta salió\?/, /BBVA débito/);
    expect(screen.getByRole('button', { name: /¿De qué sobre\?/ }).textContent).not.toContain('Despensa');
  });

  it('gasto: no deja guardar sin total, cuenta ni sobre, y no pide descripción', async () => {
    const { acciones, usuario } = await pintar('gasto');
    expect(screen.getByText('Pagaste con')).toBeDefined();
    await usuario.click(screen.getByRole('button', { name: 'Guardar gasto' }));
    expect(screen.getByText('Escribe cuánto gastaste.')).toBeDefined();
    expect(screen.getByText('Elige con qué pagaste.')).toBeDefined();
    expect(screen.getByText('Elige de qué sobre sale.')).toBeDefined();
    expect(screen.queryByText('Escribe qué fue.')).toBeNull();
    expect(acciones.registrar).not.toHaveBeenCalled();
  });

  it('gasto: la hoja de parte usa Es mía / Me la deben y dice cuánto falta por repartir', async () => {
    const { usuario } = await pintar('gasto');
    await usuario.click(screen.getByRole('button', { name: '+ Agregar parte' }));
    const hoja = screen.getByRole('dialog', { name: 'Agregar parte' });
    expect(within(hoja).getByRole('radio', { name: 'Es mía' })).toBeDefined();
    expect(within(hoja).getByRole('radio', { name: 'Me la deben' })).toBeDefined();
    expect(within(hoja).getByRole('group', { name: '¿De qué sobre sale?' })).toBeDefined();
  });
});
