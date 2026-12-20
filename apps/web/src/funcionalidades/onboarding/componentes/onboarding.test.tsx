import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it, vi } from 'vitest';
import type { PasarDemo } from '../hooks/use-pasar-a-mi-cuenta';
import { ESTADO_INICIAL_DE_ONBOARDING, type EstadoDeOnboarding } from '../servicios/onboarding';
import { Onboarding } from './onboarding';

const sugerido = { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' };

const sinPasar: PasarDemo = () => Promise.resolve({ tipo: 'listo', porRepartir: '0', conteo: { cuentas: 0, sobres: 0, categorias: 0, movimientos: 0 } });

function renderizar(estadoInicial?: EstadoDeOnboarding, pasar: PasarDemo = sinPasar) {
  return render(<Onboarding periodoSugerido={sugerido} hoy="2026-12-14" pasar={pasar} {...(estadoInicial === undefined ? {} : { estadoInicial })} />);
}

const conCuentas: EstadoDeOnboarding = {
  ...ESTADO_INICIAL_DE_ONBOARDING,
  paso: 'sobre',
  periodo: sugerido,
  cuentas: [
    { id: 'c1', tipo: 'efectivo', nombre: 'BBVA débito', saldo: centavos(1_000_000n) },
    { id: 'p1', tipo: 'persona', nombre: 'Sofi', meDebe: centavos(0n) },
  ],
};

const conSobres: EstadoDeOnboarding = {
  ...conCuentas,
  paso: 'gasto',
  sobres: [
    { id: 's1', nombre: 'Súper', tipo: 'gasto', meta: centavos(300_000n), asignado: centavos(300_000n) },
    { id: 's2', nombre: 'Casa', tipo: 'gasto', meta: centavos(100_000n), asignado: centavos(100_000n) },
  ],
  categorias: [{ id: 'k1', nombre: 'Despensa', tono: 'salvia', icono: '🥦' }],
};

async function escribirEncabezado(total: string, descripcion: string) {
  await userEvent.click(screen.getByRole('button', { name: 'Editar total, cuenta, fecha y descripción' }));
  await userEvent.type(screen.getByLabelText('¿Cuánto pagaste en total?'), total);
  await userEvent.type(screen.getByLabelText('Descripción'), descripcion);
  await userEvent.click(screen.getByRole('radio', { name: /BBVA débito/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Listo' }));
}

async function elegirSobreDeTuParte(sobre: RegExp) {
  await userEvent.click(screen.getByRole('button', { name: 'Editar parte: Tu parte, todo' }));
  await userEvent.click(screen.getByRole('radio', { name: sobre }));
  await userEvent.click(screen.getByRole('button', { name: 'Listo' }));
}

async function llegarALasCuentas() {
  renderizar();
  await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Empezar a planear' }));
}

async function agregarCuenta(tipo: string, nombre: string, campos: Readonly<Record<string, string>> = {}) {
  await userEvent.click(screen.getByRole('radio', { name: tipo }));
  await userEvent.type(screen.getByLabelText('Nombre'), nombre);
  for (const [etiqueta, valor] of Object.entries(campos)) {
    await userEvent.type(screen.getByLabelText(etiqueta), valor);
  }
  await userEvent.click(screen.getByRole('button', { name: 'Agregar cuenta' }));
}

describe('Onboarding', () => {
  it('empieza con la bienvenida y al tocar Empezar pide el periodo', async () => {
    renderizar();

    expect(screen.getByRole('heading', { name: 'Vamos paso a paso' })).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    expect(screen.getByText('Primero, dime para qué fechas vas a planear tu dinero.')).toBeDefined();
  });

  it('el periodo viene propuesto con el mes actual', async () => {
    renderizar();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));

    expect(screen.getByRole('radio', { name: 'Este mes' })).toHaveProperty('checked', true);
    expect(screen.getByLabelText('¿Cómo le llamamos? (opcional)')).toHaveProperty('placeholder', 'Diciembre 2026');
  });

  it('marca la fecha de término cuando el periodo termina antes de empezar', async () => {
    renderizar();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Otras fechas' }));
    const termina = screen.getByLabelText('Hasta');
    await userEvent.clear(termina);
    await userEvent.type(termina, '2026-11-01');
    await userEvent.click(screen.getByRole('button', { name: 'Empezar a planear' }));

    expect(termina.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('El periodo debe terminar después de empezar.')).toBeDefined();
  });

  it('al crear el periodo pasa a cuentas y explica el tipo elegido con ejemplos', async () => {
    await llegarALasCuentas();

    expect(screen.getByRole('heading', { name: 'Nueva cuenta' })).toBeDefined();
    expect(screen.getByText('Dinero que ya es tuyo y puedes usar.')).toBeDefined();
    await userEvent.click(screen.getByRole('radio', { name: 'Persona' }));
    expect(screen.getByText('Ej.: Ian, tu hermana, tu roomie.')).toBeDefined();
  });

  it('las cuentas agregadas aparecen en la lista y el formulario queda listo para otra', async () => {
    await llegarALasCuentas();
    await agregarCuenta('Efectivo o débito', 'BBVA débito', { 'Cuánto tiene hoy': '12,500' });

    expect(screen.getByRole('list', { name: 'Cuentas que creaste' }).textContent).toContain('BBVA débito');
    expect(screen.getByRole('list', { name: 'Cuentas que creaste' }).textContent).toContain('$12,500.00');
    expect(screen.getByLabelText('Nombre')).toHaveProperty('value', '');
  });

  it('no deja seguir a los sobres solo con una tarjeta y lo explica', async () => {
    await llegarALasCuentas();
    await agregarCuenta('Tarjeta de crédito', 'BBVA Azul', { 'Día de corte': '3', 'Día límite de pago': '23' });

    expect(screen.getByRole('button', { name: 'Seguir con los sobres' })).toHaveProperty('disabled', true);
    expect(screen.getByText('Para seguir necesitas al menos una cuenta de efectivo o débito.')).toBeDefined();
  });

  it('con una cuenta de débito ya deja seguir a los sobres', async () => {
    await llegarALasCuentas();
    await agregarCuenta('Efectivo o débito', 'Cartera');
    await userEvent.click(screen.getByRole('button', { name: 'Seguir con los sobres' }));

    expect(screen.getByRole('heading', { name: 'Nuevo sobre' })).toBeDefined();
  });

  it('no deja repetir el nombre de una cuenta', async () => {
    await llegarALasCuentas();
    await agregarCuenta('Efectivo o débito', 'Cartera');
    await agregarCuenta('Efectivo o débito', 'cartera');

    expect(screen.getByText('Ya tienes una cuenta con ese nombre.')).toBeDefined();
  });

  it('regresar desde cuentas vuelve al periodo con lo que ya se había guardado', async () => {
    await llegarALasCuentas();
    await userEvent.click(screen.getByRole('button', { name: 'Regresar' }));

    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDefined();
    expect(screen.getByLabelText('¿Cómo le llamamos? (opcional)')).toHaveProperty('value', 'Diciembre 2026');
  });

  it('el sobre toma la meta como lo que le pones hoy y lo descuenta de Por repartir', async () => {
    renderizar(conCuentas);
    expect(screen.getByText('Por repartir: $10,000.00')).toBeDefined();
    await userEvent.type(screen.getByLabelText('Nombre'), 'Súper');
    await userEvent.type(screen.getByLabelText('Meta por periodo'), '3,000');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar sobre' }));

    expect(screen.getByRole('list', { name: 'Sobres que creaste' }).textContent).toContain('Súper');
    expect(screen.getByText('Por repartir: $7,000.00')).toBeDefined();
  });

  it('no deja ponerle a un sobre más de lo que hay por repartir', async () => {
    renderizar(conCuentas);
    await userEvent.type(screen.getByLabelText('Nombre'), 'Vacaciones');
    await userEvent.click(screen.getByRole('radio', { name: /Para ahorrar/ }));
    await userEvent.type(screen.getByLabelText('Meta por periodo'), '20,000');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar sobre' }));

    expect(screen.getByText('Solo tienes $10,000.00 por repartir. Pon menos o déjalo en 0.')).toBeDefined();
  });

  it('la categoría se puede saltar y, si la creas, aparece con su color e ícono', async () => {
    renderizar({ ...conSobres, paso: 'categoria', categorias: [] });
    expect(screen.getByRole('button', { name: 'Saltar por ahora' })).toBeDefined();
    await userEvent.type(screen.getByLabelText('Nombre'), 'Comida');
    await userEvent.click(screen.getByRole('radio', { name: '🍜' }));
    await userEvent.click(screen.getByRole('button', { name: 'Agregar categoría' }));

    expect(screen.getByRole('list', { name: 'Categorías que creaste' }).textContent).toContain('Comida');
    expect(screen.getByRole('button', { name: 'Seguir con un gasto' })).toBeDefined();
  });

  it('un gasto sin total ni descripción no se guarda y dice qué falta', async () => {
    renderizar(conSobres);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar gasto' }));

    expect(screen.getByRole('alert').textContent).toContain('Escribe cuánto gastaste.');
    expect(screen.getByRole('alert').textContent).toContain('Escribe qué fue.');
  });

  it('el gasto explica con negritas qué es la cuenta y qué es el sobre', () => {
    renderizar(conSobres);

    expect(screen.getByText('La cuenta').tagName).toBe('STRONG');
    expect(screen.getByText('El sobre').tagName).toBe('STRONG');
    expect(screen.getByText(/es de dónde sale el dinero de verdad/)).toBeDefined();
    expect(screen.getByText(/el sobre solo dice en qué lo piensas usar/)).toBeDefined();
    expect(screen.getByText('Ejemplo: pagas el súper con tu tarjeta de débito (cuenta) y sale del sobre Comida (sobre).')).toBeDefined();
  });

  it('el ejemplo de las partes marca en negritas la cuenta, el sobre, el gasto y quién te debe', () => {
    renderizar(conSobres);

    for (const palabra of ['cuenta débito', 'sobre Súper', 'gasto Despensa', 'Sofi te los debe']) {
      expect(screen.getByText(palabra).tagName).toBe('STRONG');
    }
    expect(screen.queryByText(/categoría Despensa/)).toBeNull();
  });

  it('los campos dicen cuál es la cuenta y cuál el sobre', async () => {
    renderizar(conSobres);
    expect(screen.getByText('Con qué pagaste (cuenta)')).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'Editar parte: Tu parte, todo' }));

    expect(screen.getByRole('group', { name: 'De qué sobre sale' })).toBeDefined();
  });

  it('el gasto abre sin cuenta ni sobre elegidos', () => {
    renderizar(conSobres);

    expect(screen.getByRole('button', { name: /^Con qué pagaste \(cuenta\)\s*Elegir ›$/ })).toBeDefined();
    expect(screen.getByRole('list', { name: 'Partes del gasto' }).textContent).toContain('Elige un sobre');
  });

  it('guardar sin cuenta ni sobre dice que faltan los dos', async () => {
    renderizar(conSobres);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar gasto' }));

    expect(screen.getByRole('alert').textContent).toContain('Elige con qué pagaste.');
    expect(screen.getByRole('alert').textContent).toContain('Elige de qué sobre sale cada parte.');
  });

  it('el préstamo abre sin persona, cuenta ni sobre elegidos', () => {
    renderizar({ ...conSobres, paso: 'prestamo' });

    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toEqual([]);
  });

  it('un gasto simple se lleva todo y pasa al préstamo', async () => {
    renderizar(conSobres);
    await escribirEncabezado('350', 'Tacos');
    await elegirSobreDeTuParte(/Súper/);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar gasto' }));

    expect(screen.getByRole('heading', { name: 'Prestar dinero' })).toBeDefined();
  });

  it('al agregar la parte de alguien, tu parte se queda con lo que sobra', async () => {
    renderizar(conSobres);
    await escribirEncabezado('1,200', 'Súper con Sofi');
    await elegirSobreDeTuParte(/Súper/);
    await userEvent.click(screen.getByRole('button', { name: '+ Agregar otra parte' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Me lo deben' }));
    await userEvent.click(screen.getByRole('radio', { name: /Sofi/ }));
    await userEvent.click(screen.getByRole('radio', { name: /Súper/ }));
    await userEvent.type(screen.getByLabelText('¿Cuánto te debe de esto?'), '450');
    await userEvent.type(screen.getByLabelText('Nota (opcional)'), 'Me paga el viernes');
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));

    expect(screen.getByText('✓ Todo repartido')).toBeDefined();
    expect(screen.getByRole('list', { name: 'Partes del gasto' }).textContent).toContain('$750.00');
    expect(screen.getByRole('list', { name: 'Partes del gasto' }).textContent).toContain('🤝 Sofi te debe');
    expect(screen.getByText('Me paga el viernes')).toBeDefined();
  });

  it('con partes que no llegan al total, dice cuánto falta y ofrece usarlo', async () => {
    renderizar(conSobres);
    await escribirEncabezado('1,200', 'Súper');
    await userEvent.click(screen.getByRole('button', { name: 'Editar parte: Tu parte, todo' }));
    await userEvent.type(screen.getByLabelText('¿Cuánto?'), '900');
    await userEvent.click(screen.getByRole('radio', { name: /Súper/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));
    await userEvent.click(screen.getByRole('button', { name: '+ Agregar otra parte' }));
    await userEvent.click(screen.getByRole('radio', { name: /Casa/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Usar lo que falta: $300.00' }));
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));

    expect(screen.getByText('✓ Todo repartido')).toBeDefined();
  });

  it('una parte se puede quitar', async () => {
    renderizar(conSobres);
    await escribirEncabezado('500', 'Cena');
    await elegirSobreDeTuParte(/Súper/);
    await userEvent.click(screen.getByRole('button', { name: '+ Agregar otra parte' }));
    await userEvent.type(screen.getByLabelText('¿Cuánto?'), '100');
    await userEvent.click(screen.getByRole('radio', { name: /Casa/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));
    await userEvent.click(screen.getByRole('button', { name: /Editar parte: .*\$100\.00/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Quitar esta parte' }));

    expect(screen.getByRole('button', { name: 'Editar parte: Tu parte, todo' })).toBeDefined();
  });

  it('agregar a alguien desde el drawer de la parte lo deja elegido y conserva el monto escrito', async () => {
    renderizar(conSobres);
    await escribirEncabezado('1,200', 'Súper');
    await userEvent.click(screen.getByRole('button', { name: '+ Agregar otra parte' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Me lo deben' }));
    await userEvent.type(screen.getByLabelText('¿Cuánto te debe de esto?'), '450');
    await userEvent.click(screen.getByRole('button', { name: '+ Nueva persona' }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'Ian');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(screen.queryByRole('dialog', { name: 'Nueva persona' })).toBeNull();
    expect(screen.getByRole('radio', { name: /Ian/ })).toHaveProperty('checked', true);
    expect(screen.getByLabelText('¿Cuánto te debe de esto?')).toHaveProperty('value', '450');
  });

  it('el drawer de persona nueva no deja un nombre repetido', async () => {
    renderizar({ ...conSobres, paso: 'prestamo' });
    await userEvent.click(screen.getByRole('button', { name: '+ Nueva persona' }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'sofi');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(screen.getByText('Ya tienes una cuenta con ese nombre.')).toBeDefined();
  });

  it('Escape cierra solo el drawer de persona nueva y deja abierta la parte', async () => {
    renderizar(conSobres);
    await userEvent.click(screen.getByRole('button', { name: '+ Agregar otra parte' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Me lo deben' }));
    await userEvent.click(screen.getByRole('button', { name: '+ Nueva persona' }));
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: 'Nueva persona' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Nueva parte' })).toBeDefined();
  });

  it('una parte mayor a lo que queda por repartir no se guarda y lo dice', async () => {
    renderizar(conSobres);
    await escribirEncabezado('500', 'Cena');
    await userEvent.click(screen.getByRole('button', { name: '+ Agregar otra parte' }));
    await userEvent.type(screen.getByLabelText('¿Cuánto?'), '600');
    await userEvent.click(screen.getByRole('radio', { name: /Casa/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));

    expect(screen.getByText('Solo quedan $500.00 por repartir.')).toBeDefined();
  });

  it('bajar el total por debajo de lo que suman las partes no se guarda y lo dice', async () => {
    renderizar(conSobres);
    await escribirEncabezado('500', 'Cena');
    await userEvent.click(screen.getByRole('button', { name: '+ Agregar otra parte' }));
    await userEvent.type(screen.getByLabelText('¿Cuánto?'), '300');
    await userEvent.click(screen.getByRole('radio', { name: /Casa/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Editar total, cuenta, fecha y descripción' }));
    const total = screen.getByLabelText('¿Cuánto pagaste en total?');
    await userEvent.clear(total);
    await userEvent.type(total, '200');
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));

    expect(screen.getByText('Tus partes ya suman $300.00. Sube el total o ajusta las partes.')).toBeDefined();
  });

  it('el préstamo dice cuánto te deberá la persona después', async () => {
    renderizar({ ...conSobres, paso: 'prestamo' });
    await userEvent.click(screen.getByRole('radio', { name: /Sofi/ }));
    await userEvent.type(screen.getByLabelText('Cuánto'), '250');

    expect(screen.getByText('Después de esto, Sofi te deberá $250.00.')).toBeDefined();
  });

  it('sin personas, el préstamo deja agregar una ahí mismo', async () => {
    renderizar({ ...conSobres, paso: 'prestamo', cuentas: conSobres.cuentas.filter((cuenta) => cuenta.tipo !== 'persona') });
    expect(screen.getByText('Aún no tienes a nadie.')).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: '+ Nueva persona' }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'Ian');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(screen.getByRole('radio', { name: /Ian/ })).toHaveProperty('checked', true);
  });

  it('el resumen deja fuera los movimientos de práctica y pasa lo marcado a la cuenta real', async () => {
    const pasar = vi.fn<PasarDemo>(() =>
      Promise.resolve({ tipo: 'listo', porRepartir: '600000', conteo: { cuentas: 2, sobres: 2, categorias: 1, movimientos: 0 } }),
    );
    const pago = {
      id: 'g1',
      cuentaId: 'c1',
      descripcion: 'Tacos',
      fecha: '2026-12-14',
      partes: [{ tipo: 'gasto', monto: centavos(35_000n), sobreId: 's1', categoriaId: null, nota: '' }],
    } as const;
    renderizar({ ...conSobres, paso: 'resumen', pagos: [pago] }, pasar);

    expect(screen.getByRole('checkbox', { name: /Tacos/ })).toHaveProperty('checked', false);
    await userEvent.click(screen.getByRole('button', { name: 'Pasar 6 cosas a mi cuenta' }));

    expect(pasar.mock.calls[0]?.[0].pagos).toEqual([]);
    expect(await screen.findByRole('heading', { name: 'Tu cuenta está lista' })).toBeDefined();
    expect(screen.getByText('$6,000.00')).toBeDefined();
  });

  it('mientras pasa el demo a tu cuenta muestra una pantalla de carga sin botones', async () => {
    let terminar: (resultado: Awaited<ReturnType<PasarDemo>>) => void = () => undefined;
    const pasar = vi.fn<PasarDemo>(
      () =>
        new Promise((resolver) => {
          terminar = resolver;
        }),
    );
    renderizar({ ...conSobres, paso: 'resumen' }, pasar);
    await userEvent.click(screen.getByRole('button', { name: /^Pasar \d+ cosas? a mi cuenta$/ }));

    expect(screen.getByRole('status', { name: 'Pasando todo a tu cuenta' })).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Pasando todo a tu cuenta…' })).toBeDefined();
    expect(screen.queryAllByRole('button')).toEqual([]);
    terminar({ tipo: 'listo', porRepartir: '0', conteo: { cuentas: 2, sobres: 2, categorias: 1, movimientos: 0 } });
    expect(await screen.findByRole('heading', { name: 'Tu cuenta está lista' })).toBeDefined();
  });

  it('si pasar falla, dice qué faltó y deja intentarlo otra vez con lo que ya pasó', async () => {
    const pasar = vi
      .fn<PasarDemo>()
      .mockResolvedValueOnce({ tipo: 'fallo', hechos: { inicio: 'hecho', periodo: 'r1' }, pendiente: 'Sobre Súper', mensaje: 'No pudimos conectar con el servidor. Revisa tu internet.' })
      .mockResolvedValueOnce({ tipo: 'listo', porRepartir: '0', conteo: { cuentas: 2, sobres: 2, categorias: 1, movimientos: 0 } });
    renderizar({ ...conSobres, paso: 'resumen' }, pasar);
    await userEvent.click(screen.getByRole('button', { name: /Pasar \d+ cosas a mi cuenta/ }));

    expect(await screen.findByText('Sobre Súper')).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'Intentar otra vez' }));

    expect(pasar.mock.calls[1]?.[1]).toEqual({ inicio: 'hecho', periodo: 'r1' });
    expect(await screen.findByRole('heading', { name: 'Tu cuenta está lista' })).toBeDefined();
  });
});
