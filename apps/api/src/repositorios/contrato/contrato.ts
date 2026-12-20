import { randomUUID } from 'node:crypto';
import {
  CuentaConSaldo,
  CuentaDeSistema,
  centavos,
  type MovimientoPresupuestoBorrador,
  NombreRepetido,
  negar,
  SobreConSaldo,
  SobreDeSistema,
  type SobreAlCierre,
  TieneMovimientos,
  textoParaBuscar,
} from '@presupuestos/dominio';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FiltroDelHistorial, OperacionNueva, Repositorios } from '../index.js';

export interface IdsDelEscenario {
  readonly debito: string;
  readonly tarjeta: string;
  readonly gastos: string;
  readonly comida: string;
  readonly porRepartir: string;
  readonly pagoTarjeta: string;
  readonly periodoAbierto: string;
  readonly periodoCerrado: string;
  readonly periodoAjeno: string;
  readonly debitoAjeno: string;
  readonly comidaAjena: string;
}

export interface EscenarioDeContrato {
  readonly repos: Repositorios;
  readonly usuarioId: string;
  readonly otroUsuarioId: string;
  readonly usuarioSinPreparar: string;
  readonly ids: IdsDelEscenario;
  readonly cerrar: () => Promise<void>;
}

export const FECHAS_DEL_ESCENARIO = {
  periodoCerrado: { inicia: '2025-05-15', termina: '2025-06-14' },
  periodoAbierto: { inicia: '2025-06-15', termina: '2025-07-14' },
  periodoSiguiente: { inicia: '2025-07-15', termina: '2025-08-14' },
} as const;

const MONTO_ENORME = centavos(9_007_199_254_740_993n);

export function probarContratoDeRepositorios(nombre: string, preparar: () => Promise<EscenarioDeContrato>): void {
  describe(`contrato de repositorios: ${nombre}`, () => {
    let escenario: EscenarioDeContrato;
    let chucheriasId = '';
    let gastosLibresId = '';
    let periodoSiguienteId = '';

    beforeAll(async () => {
      escenario = await preparar();
    });

    afterAll(async () => {
      await escenario.cerrar();
    });

    async function saldoEn(periodoId: string, sobreId: string): Promise<bigint> {
      const saldos = await escenario.repos.presupuesto.saldosHasta(escenario.usuarioId, periodoId);
      return saldos.find((saldo) => saldo.sobreId === sobreId)?.saldo ?? 0n;
    }

    function asignacion(monto: bigint): MovimientoPresupuestoBorrador[] {
      return [
        { sobreId: escenario.ids.porRepartir, monto: centavos(-monto), clase: 'asignacion' },
        { sobreId: escenario.ids.comida, monto: centavos(monto), clase: 'asignacion' },
      ];
    }

    function gastoDePrueba(cambios: Partial<OperacionNueva> = {}): OperacionNueva {
      return {
        usuarioId: escenario.usuarioId,
        fecha: '2025-06-20',
        descripcion: 'Súper',
        notas: null,
        clase: 'gasto',
        claveIdempotencia: randomUUID(),
        periodoId: escenario.ids.periodoAbierto,
        movimientos: [
          { cuentaId: escenario.ids.debito, monto: negar(MONTO_ENORME) },
          { cuentaId: escenario.ids.gastos, monto: MONTO_ENORME },
        ],
        movimientosPresupuesto: [{ sobreId: escenario.ids.comida, monto: negar(MONTO_ENORME), clase: 'gasto' }],
        ...cambios,
      };
    }

    it('perfiles: preparar crea Gastos, Capital y Por repartir una sola vez aunque se llame dos veces', async () => {
      const nuevo = escenario.usuarioSinPreparar;
      await escenario.repos.perfiles.preparar(nuevo);
      await escenario.repos.perfiles.preparar(nuevo);

      expect(await escenario.repos.cuentas.buscarDeSistema(nuevo, 'sin_categoria')).toMatchObject({ tipo: 'gasto' });
      expect(await escenario.repos.cuentas.buscarDeSistema(nuevo, 'capital')).toMatchObject({ tipo: 'capital' });
      expect(await escenario.repos.sobres.buscarPorRepartir(nuevo)).toMatchObject({ tipo: 'por_repartir' });
      expect(await escenario.repos.cuentas.listar(nuevo)).toEqual([]);
      expect(await escenario.repos.sobres.listar(nuevo)).toHaveLength(1);
    });

    it('cuentas: encuentra una cuenta propia con su tipo', async () => {
      expect(await escenario.repos.cuentas.buscar(escenario.usuarioId, escenario.ids.tarjeta)).toEqual({
        id: escenario.ids.tarjeta,
        tipo: 'tarjeta',
      });
    });

    it('cuentas: no encuentra la cuenta de otro usuario', async () => {
      expect(await escenario.repos.cuentas.buscar(escenario.usuarioId, escenario.ids.debitoAjeno)).toBeNull();
    });

    it('cuentas: un id que no existe o mal formado da null, no un error', async () => {
      expect(await escenario.repos.cuentas.buscar(escenario.usuarioId, randomUUID())).toBeNull();
      expect(await escenario.repos.cuentas.buscar(escenario.usuarioId, 'no-existe')).toBeNull();
    });

    it('cuentas: devuelve la cuenta de sistema Gastos del usuario', async () => {
      expect(await escenario.repos.cuentas.buscarDeSistema(escenario.usuarioId, 'sin_categoria')).toEqual({
        id: escenario.ids.gastos,
        tipo: 'gasto',
      });
    });

    it('cuentas: una cuenta de inversión oculta se guarda así, y ocultar se puede cambiar', async () => {
      const nombre = `GBM ${randomUUID().slice(0, 8)}`;
      const gbm = await escenario.repos.cuentas.crear({
        usuarioId: escenario.usuarioId,
        nombre,
        tipo: 'efectivo',
        esInversion: true,
        oculta: true,
      });
      const leer = async () => (await escenario.repos.cuentas.listar(escenario.usuarioId)).find((cuenta) => cuenta.id === gbm.id);

      expect(await leer()).toMatchObject({ tipo: 'efectivo', esInversion: true, oculta: true });
      await escenario.repos.cuentas.editar(escenario.usuarioId, gbm.id, { oculta: false });
      expect(await leer()).toMatchObject({ esInversion: true, oculta: false });
    });

    it('cuentas: buscar o crear por nombre crea la fuente una sola vez, sin importar mayúsculas', async () => {
      const nombre = `Rendimientos ${randomUUID().slice(0, 8)}`;
      const primera = await escenario.repos.cuentas.buscarOCrearPorNombre(escenario.usuarioId, 'ingreso', nombre);
      const segunda = await escenario.repos.cuentas.buscarOCrearPorNombre(escenario.usuarioId, 'ingreso', nombre.toUpperCase());

      expect(segunda).toEqual(primera);
      expect(primera.tipo).toBe('ingreso');
    });

    it('cuentas: crear una tarjeta también crea su Pago de tarjeta', async () => {
      const tarjeta = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Oro', tipo: 'tarjeta' });

      expect(tarjeta.tipo).toBe('tarjeta');
      expect(await escenario.repos.sobres.buscarPagoDeTarjeta(escenario.usuarioId, tarjeta.id)).toMatchObject({
        tipo: 'pago_tarjeta',
        cuentaTarjetaId: tarjeta.id,
      });
    });

    it('cuentas: un nombre repetido se rechaza con NOMBRE_REPETIDO', async () => {
      await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Ana', tipo: 'persona' });

      await expect(
        escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Ana', tipo: 'persona' }),
      ).rejects.toMatchObject({ codigo: 'NOMBRE_REPETIDO' });
    });

    it('cuentas: un nombre que solo cambia en mayúsculas o espacios se rechaza con NOMBRE_REPETIDO', async () => {
      await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Cartera', tipo: 'efectivo' });

      await expect(
        escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: ' cartera ', tipo: 'efectivo' }),
      ).rejects.toMatchObject({ codigo: 'NOMBRE_REPETIDO' });
    });

    it('cuentas: crear la tarjeta Nu cuando ya existe el sobre "Pago de Nu" se rechaza y no crea la cuenta', async () => {
      await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: 'Pago de Nu',
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
      });

      await expect(
        escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Nu', tipo: 'tarjeta' }),
      ).rejects.toMatchObject({ codigo: 'NOMBRE_DE_PAGO_DE_TARJETA_OCUPADO' });
      expect((await escenario.repos.cuentas.listar(escenario.usuarioId)).map((cuenta) => cuenta.nombre)).not.toContain('Nu');
    });

    it('cuentas: listar da el saldo de cada cuenta propia y esconde las de sistema', async () => {
      const ahorro = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Ahorros', tipo: 'efectivo' });
      const cuentas = await escenario.repos.cuentas.listar(escenario.usuarioId);

      expect(cuentas).toContainEqual({
        id: ahorro.id,
        tipo: 'efectivo',
        nombre: 'Ahorros',
        saldo: 0n,
        diaDeCorte: null,
        diaLimite: null,
        icono: null,
        esInversion: false,
        oculta: false,
        archivada: false,
      });
      expect(cuentas.map((cuenta) => cuenta.id)).not.toContain(escenario.ids.gastos);
    });

    it('cuentas: una tarjeta creada con sus días de corte y límite los muestra al listar, y se pueden cambiar', async () => {
      const tarjeta = await escenario.repos.cuentas.crear({
        usuarioId: escenario.usuarioId,
        nombre: 'Plata',
        tipo: 'tarjeta',
        diaDeCorte: 5,
        diaLimite: 25,
      });
      const alCrear = (await escenario.repos.cuentas.listar(escenario.usuarioId)).find((cuenta) => cuenta.id === tarjeta.id);
      await escenario.repos.cuentas.cambiarDiasDeTarjeta(escenario.usuarioId, tarjeta.id, { diaDeCorte: 31, diaLimite: 20 });
      const despues = (await escenario.repos.cuentas.listar(escenario.usuarioId)).find((cuenta) => cuenta.id === tarjeta.id);

      expect(alCrear).toMatchObject({ diaDeCorte: 5, diaLimite: 25 });
      expect(despues).toMatchObject({ diaDeCorte: 31, diaLimite: 20 });
    });

    it('cuentas: cambiar los días de la tarjeta de otro usuario se rechaza con CUENTA_NO_ENCONTRADA', async () => {
      await expect(
        escenario.repos.cuentas.cambiarDiasDeTarjeta(escenario.otroUsuarioId, escenario.ids.tarjeta, {
          diaDeCorte: 5,
          diaLimite: 25,
        }),
      ).rejects.toMatchObject({ codigo: 'CUENTA_NO_ENCONTRADA' });
    });

    it('cuentas: los movimientos de una cuenta traen fecha, descripción, notas y clase de su transacción', async () => {
      const transaccionId = await escenario.repos.operaciones.guardar(
        gastoDePrueba({ descripcion: 'Farmacia', notas: 'Paracetamol y curitas' }),
      );
      const movimientos = await escenario.repos.cuentas.movimientos(escenario.usuarioId, escenario.ids.debito);

      expect(movimientos).toContainEqual({
        transaccionId,
        fecha: '2025-06-20',
        descripcion: 'Farmacia',
        notas: 'Paracetamol y curitas',
        notasDeLaParte: null,
        clase: 'gasto',
        monto: negar(MONTO_ENORME),
      });
    });

    it('cuentas: la nota de una parte vuelve solo en el movimiento de esa parte', async () => {
      const transaccionId = await escenario.repos.operaciones.guardar(
        gastoDePrueba({
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-65_000n) },
            { cuentaId: escenario.ids.gastos, monto: centavos(65_000n), notas: 'Comida corrida' },
          ],
          movimientosPresupuesto: [{ sobreId: escenario.ids.comida, monto: centavos(-65_000n), clase: 'gasto' }],
        }),
      );
      const deLaCategoria = await escenario.repos.cuentas.movimientos(escenario.usuarioId, escenario.ids.gastos);
      const delDebito = await escenario.repos.cuentas.movimientos(escenario.usuarioId, escenario.ids.debito);

      expect(deLaCategoria.find((fila) => fila.transaccionId === transaccionId)?.notasDeLaParte).toBe('Comida corrida');
      expect(delDebito.find((fila) => fila.transaccionId === transaccionId)?.notasDeLaParte).toBeNull();
    });

    it('cuentas: una categoría guarda su color y su ícono, y sin ellos quedan vacíos', async () => {
      const gatitos = await escenario.repos.cuentas.crear({
        usuarioId: escenario.usuarioId,
        nombre: 'Gatitos',
        tipo: 'gasto',
        color: 'durazno',
        icono: '🐱',
      });
      const categorias = await escenario.repos.cuentas.gastadoPorCategoria(escenario.usuarioId, escenario.ids.periodoAbierto);

      expect(categorias.find((fila) => fila.id === gatitos.id)).toMatchObject({ color: 'durazno', icono: '🐱' });
      expect(categorias.find((fila) => fila.id === escenario.ids.gastos)).toMatchObject({ color: null, icono: null });
    });

    it('cuentas: lo gastado por categoría suma el periodo pedido y marca la cuenta Gastos como sin categoría', async () => {
      const chucherias = await escenario.repos.cuentas.crear({
        usuarioId: escenario.usuarioId,
        nombre: 'Chucherías',
        tipo: 'gasto',
      });
      const gastosLibres = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: 'Gastos libres',
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
      });
      const gastoEnChucherias = (periodoId: string, fecha: string, monto: bigint): OperacionNueva =>
        gastoDePrueba({
          fecha,
          periodoId,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-monto) },
            { cuentaId: chucherias.id, monto: centavos(monto) },
          ],
          movimientosPresupuesto: [{ sobreId: gastosLibres.id, monto: centavos(-monto), clase: 'gasto' }],
        });
      await escenario.repos.operaciones.guardar(gastoEnChucherias(escenario.ids.periodoAbierto, '2025-06-21', 3500n));
      await escenario.repos.operaciones.guardar(gastoEnChucherias(escenario.ids.periodoAbierto, '2025-06-22', 1500n));
      chucheriasId = chucherias.id;
      gastosLibresId = gastosLibres.id;

      const categorias = await escenario.repos.cuentas.gastadoPorCategoria(escenario.usuarioId, escenario.ids.periodoAbierto);

      expect(categorias).toContainEqual({
        id: chucherias.id,
        nombre: 'Chucherías',
        sinCategoria: false,
        color: null,
        icono: null,
        archivada: false,
        gastado: 5000n,
      });
      expect(categorias.find((categoria) => categoria.id === escenario.ids.gastos)?.sinCategoria).toBe(true);
      expect(
        await escenario.repos.cuentas.gastadoPorCategoria(escenario.otroUsuarioId, escenario.ids.periodoAbierto),
      ).not.toContainEqual(expect.objectContaining({ id: chucherias.id }));
    });

    it('sobres: encuentra un sobre propio y no el de otro usuario', async () => {
      expect(await escenario.repos.sobres.buscar(escenario.usuarioId, escenario.ids.comida)).toEqual({
        id: escenario.ids.comida,
        tipo: 'gasto',
        cuentaTarjetaId: null,
      });
      expect(await escenario.repos.sobres.buscar(escenario.usuarioId, escenario.ids.comidaAjena)).toBeNull();
    });

    it('sobres: encuentra el Pago de tarjeta de una tarjeta, y nada para el débito', async () => {
      expect(await escenario.repos.sobres.buscarPagoDeTarjeta(escenario.usuarioId, escenario.ids.tarjeta)).toEqual({
        id: escenario.ids.pagoTarjeta,
        tipo: 'pago_tarjeta',
        cuentaTarjetaId: escenario.ids.tarjeta,
      });
      expect(await escenario.repos.sobres.buscarPagoDeTarjeta(escenario.usuarioId, escenario.ids.debito)).toBeNull();
    });

    it('sobres: devuelve el Por repartir del usuario', async () => {
      expect(await escenario.repos.sobres.buscarPorRepartir(escenario.usuarioId)).toEqual({
        id: escenario.ids.porRepartir,
        tipo: 'por_repartir',
        cuentaTarjetaId: null,
      });
    });

    it('sobres: crear guarda la meta y aparece al listar; un nombre repetido se rechaza', async () => {
      const gatitos = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: 'Gatitos',
        tipo: 'ahorro',
        montoObjetivo: centavos(100_000n),
      });

      expect(await escenario.repos.sobres.listar(escenario.usuarioId)).toContainEqual({
        id: gatitos.id,
        tipo: 'ahorro',
        cuentaTarjetaId: null,
        nombre: 'Gatitos',
        montoObjetivo: 100_000n,
        icono: null,
        descripcion: null,
        archivado: false,
      });
      await expect(
        escenario.repos.sobres.crear({
          usuarioId: escenario.usuarioId,
          nombre: 'Gatitos',
          tipo: 'gasto',
          montoObjetivo: centavos(0n),
        }),
      ).rejects.toMatchObject({ codigo: 'NOMBRE_REPETIDO' });
    });

    it('periodos: encuentra el periodo que incluye una fecha, contando el primer y el último día', async () => {
      for (const fecha of ['2025-06-15', '2025-06-30', '2025-07-14']) {
        expect(await escenario.repos.periodos.buscarQueIncluye(escenario.usuarioId, fecha)).toEqual({
          id: escenario.ids.periodoAbierto,
          ...FECHAS_DEL_ESCENARIO.periodoAbierto,
          cerrado: false,
        });
      }
    });

    it('periodos: indica si el periodo está cerrado', async () => {
      expect(await escenario.repos.periodos.buscarQueIncluye(escenario.usuarioId, '2025-05-20')).toMatchObject({
        id: escenario.ids.periodoCerrado,
        cerrado: true,
      });
    });

    it('periodos: da null para una fecha que ningún periodo incluye', async () => {
      expect(await escenario.repos.periodos.buscarQueIncluye(escenario.usuarioId, '2024-01-01')).toBeNull();
    });

    it('periodos: busca un periodo propio por id, y da null para uno ajeno o mal formado', async () => {
      expect(await escenario.repos.periodos.buscar(escenario.usuarioId, escenario.ids.periodoAbierto)).toEqual({
        id: escenario.ids.periodoAbierto,
        ...FECHAS_DEL_ESCENARIO.periodoAbierto,
        cerrado: false,
      });
      expect(await escenario.repos.periodos.buscar(escenario.usuarioId, escenario.ids.periodoAjeno)).toBeNull();
      expect(await escenario.repos.periodos.buscar(escenario.usuarioId, 'no-existe')).toBeNull();
    });

    it('periodos: el primer periodo abierto después de una fecha es el más cercano', async () => {
      expect(
        await escenario.repos.periodos.buscarPrimeroAbiertoDespues(
          escenario.usuarioId,
          FECHAS_DEL_ESCENARIO.periodoCerrado.termina,
        ),
      ).toMatchObject({ id: escenario.ids.periodoAbierto });
    });

    it('periodos: el primer periodo de un usuario se crea con su nombre y aparece al listar', async () => {
      const nuevo = await escenario.repos.periodos.crear({
        usuarioId: escenario.usuarioSinPreparar,
        nombre: 'Enero 2026',
        inicia: '2026-01-15',
        termina: '2026-02-14',
      });

      expect(await escenario.repos.periodos.listar(escenario.usuarioSinPreparar)).toEqual([{ ...nuevo, nombre: 'Enero 2026' }]);
    });

    it('periodos: el día de pago de un usuario nuevo es el 1', async () => {
      expect(await escenario.repos.perfiles.diaDePago(escenario.usuarioSinPreparar)).toBe(1);
    });

    it('periodos: crear otro periodo mientras hay uno abierto se rechaza con HAY_UN_PERIODO_ABIERTO', async () => {
      const antes = await escenario.repos.periodos.listar(escenario.usuarioId);

      await expect(
        escenario.repos.periodos.crear({
          usuarioId: escenario.usuarioId,
          nombre: 'Julio 2025',
          ...FECHAS_DEL_ESCENARIO.periodoSiguiente,
        }),
      ).rejects.toMatchObject({ codigo: 'HAY_UN_PERIODO_ABIERTO' });
      expect(await escenario.repos.periodos.listar(escenario.usuarioId)).toHaveLength(antes.length);
    });

    it('periodos: editar cambia el nombre y el fin del periodo abierto', async () => {
      const [periodo] = await escenario.repos.periodos.listar(escenario.usuarioSinPreparar);
      if (periodo === undefined) {
        throw new Error('Falta el periodo del usuario sin preparar');
      }
      const editado = await escenario.repos.periodos.editar(escenario.usuarioSinPreparar, periodo.id, {
        nombre: 'Enero largo',
        termina: '2026-02-20',
      });

      expect(editado).toEqual({ ...periodo, nombre: 'Enero largo', termina: '2026-02-20' });
      expect(
        await escenario.repos.periodos.fechasDeMovimientos(escenario.usuarioSinPreparar, periodo.id, periodo.inicia),
      ).toEqual({
        primera: null,
        ultima: null,
      });
    });

    it('periodos: mover el inicio para que ya no siga al periodo anterior se rechaza con PERIODO_NO_CONTIGUO', async () => {
      await expect(
        escenario.repos.periodos.editar(escenario.usuarioId, escenario.ids.periodoAbierto, { inicia: '2025-06-16' }),
      ).rejects.toMatchObject({ codigo: 'PERIODO_NO_CONTIGUO' });
      expect(await escenario.repos.periodos.buscar(escenario.usuarioId, escenario.ids.periodoAbierto)).toMatchObject(
        FECHAS_DEL_ESCENARIO.periodoAbierto,
      );
    });

    it('periodos: las fechas de movimientos de un periodo van de la primera a la última desde la fecha pedida', async () => {
      await escenario.repos.presupuesto.guardarMovimientos({
        usuarioId: escenario.usuarioId,
        claveIdempotencia: null,
        periodoId: escenario.ids.periodoAbierto,
        fecha: '2025-07-10',
        movimientos: asignacion(5n),
      });
      const fechas = await escenario.repos.periodos.fechasDeMovimientos(
        escenario.usuarioId,
        escenario.ids.periodoAbierto,
        '2025-07-09',
      );

      expect(fechas).toEqual({ primera: '2025-07-10', ultima: '2025-07-10' });
    });

    it('presupuesto: el neto de ahorro por periodo suma solo los sobres de ahorro', async () => {
      const ahorro = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: `Ahorro ${randomUUID().slice(0, 8)}`,
        tipo: 'ahorro',
        montoObjetivo: centavos(0n),
      });
      const antes =
        (await escenario.repos.presupuesto.netoDeAhorroPorPeriodo(escenario.usuarioId)).get(escenario.ids.periodoAbierto) ?? 0n;
      await escenario.repos.presupuesto.guardarMovimientos({
        usuarioId: escenario.usuarioId,
        claveIdempotencia: null,
        periodoId: escenario.ids.periodoAbierto,
        fecha: '2025-06-16',
        movimientos: [
          { sobreId: escenario.ids.porRepartir, monto: centavos(-700n), clase: 'asignacion' },
          { sobreId: ahorro.id, monto: centavos(700n), clase: 'asignacion' },
        ],
      });
      const despues = await escenario.repos.presupuesto.netoDeAhorroPorPeriodo(escenario.usuarioId);

      expect((despues.get(escenario.ids.periodoAbierto) ?? 0n) - antes).toBe(700n);
    });

    it('presupuesto: deshacer un grupo lo invierte, lo marca deshecho, no se repite y su reversa no se deshace', async () => {
      const antes = await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida);
      const grupoId = await escenario.repos.presupuesto.guardarMovimientos({
        usuarioId: escenario.usuarioId,
        claveIdempotencia: null,
        periodoId: escenario.ids.periodoAbierto,
        fecha: '2025-06-16',
        movimientos: asignacion(900n),
      });
      const reversa = {
        usuarioId: escenario.usuarioId,
        grupoId,
        periodoId: escenario.ids.periodoAbierto,
        fecha: '2025-06-18',
        claveIdempotencia: null,
        movimientos: asignacion(900n).map((linea) => ({ ...linea, monto: centavos(0n - linea.monto) })),
      };
      const reversaId = await escenario.repos.presupuesto.revertirGrupo(reversa);

      expect(await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida)).toBe(antes);
      expect(await escenario.repos.historial.grupoDeSobres(escenario.usuarioId, grupoId)).toMatchObject({
        deshecha: true,
        deshechaEn: '2025-06-18',
      });
      await expect(escenario.repos.presupuesto.revertirGrupo(reversa)).rejects.toMatchObject({
        codigo: 'MOVIMIENTO_ENTRE_SOBRES_YA_DESHECHO',
      });
      await expect(escenario.repos.presupuesto.revertirGrupo({ ...reversa, grupoId: reversaId })).rejects.toMatchObject({
        codigo: 'MOVIMIENTO_ENTRE_SOBRES_YA_DESHECHO',
      });
    });

    it('presupuesto: guarda movimientos sin transacción de dinero y se reflejan en los saldos', async () => {
      const antes = await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida);
      await escenario.repos.presupuesto.guardarMovimientos({
        usuarioId: escenario.usuarioId,
        claveIdempotencia: null,
        periodoId: escenario.ids.periodoAbierto,
        fecha: '2025-06-16',
        movimientos: asignacion(MONTO_ENORME),
      });

      expect((await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida)) - antes).toBe(MONTO_ENORME);
    });

    it('presupuesto: con la misma clave, guardar dos veces devuelve el mismo grupo y no duplica', async () => {
      const antes = await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida);
      const nuevos = {
        usuarioId: escenario.usuarioId,
        periodoId: escenario.ids.periodoAbierto,
        fecha: '2025-06-16',
        movimientos: asignacion(400n),
        claveIdempotencia: randomUUID(),
      };
      const [primero, segundo] = await Promise.all([
        escenario.repos.presupuesto.guardarMovimientos(nuevos),
        escenario.repos.presupuesto.guardarMovimientos(nuevos),
      ]);

      expect(segundo).toBe(primero);
      expect((await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida)) - antes).toBe(400n);
    });

    it('presupuesto: el saldo de un sobre suma todos sus movimientos, y da cero para un sobre ajeno o mal formado', async () => {
      expect(await escenario.repos.presupuesto.saldoDeSobre(escenario.usuarioId, escenario.ids.comida)).toBe(
        await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida),
      );
      expect(await escenario.repos.presupuesto.saldoDeSobre(escenario.otroUsuarioId, escenario.ids.comida)).toBe(0n);
      expect(await escenario.repos.presupuesto.saldoDeSobre(escenario.usuarioId, 'no-es-uuid')).toBe(0n);
    });

    it('presupuesto: los movimientos de un sobre traen fecha, descripción y notas de su transacción', async () => {
      const transaccionId = await escenario.repos.operaciones.guardar(
        gastoDePrueba({ descripcion: 'Tacos', notas: 'Tres de pastor y un agua' }),
      );
      const movimientos = await escenario.repos.presupuesto.movimientosDeSobre(escenario.usuarioId, escenario.ids.comida);

      expect(movimientos).toContainEqual({
        sobreId: escenario.ids.comida,
        periodoId: escenario.ids.periodoAbierto,
        fecha: '2025-06-20',
        clase: 'gasto',
        monto: negar(MONTO_ENORME),
        transaccionId,
        descripcion: 'Tacos',
        notas: 'Tres de pastor y un agua',
      });
    });

    it('presupuesto: no deja guardar movimientos en un periodo cerrado', async () => {
      await expect(
        escenario.repos.presupuesto.guardarMovimientos({
          usuarioId: escenario.usuarioId,
          claveIdempotencia: null,
          periodoId: escenario.ids.periodoCerrado,
          fecha: '2025-05-20',
          movimientos: asignacion(100n),
        }),
      ).rejects.toThrow();
    });

    it('presupuesto: no deja guardar movimientos entre sobres que no suman cero', async () => {
      await expect(
        escenario.repos.presupuesto.guardarMovimientos({
          usuarioId: escenario.usuarioId,
          claveIdempotencia: null,
          periodoId: escenario.ids.periodoAbierto,
          fecha: '2025-06-20',
          movimientos: [{ sobreId: escenario.ids.comida, monto: centavos(100n), clase: 'asignacion' }],
        }),
      ).rejects.toThrow();
    });

    it('operaciones: lo guardado se lee igual, con montos exactos arriba de 2^53', async () => {
      const operacion = gastoDePrueba();
      const transaccionId = await escenario.repos.operaciones.guardar(operacion);
      const leida = await escenario.repos.operaciones.leer(escenario.usuarioId, transaccionId);

      expect(leida).toMatchObject({ descripcion: 'Súper', notas: null, clase: 'gasto', revertida: false });
      expect(leida?.movimientos).toHaveLength(2);
      expect(leida?.movimientos).toEqual(expect.arrayContaining([...operacion.movimientos]));
      expect(leida?.movimientosPresupuesto).toEqual(operacion.movimientosPresupuesto);
    });

    it('operaciones: un pago dividido con tarjeta, con gasto y préstamo, se guarda y se lee igual', async () => {
      const ian = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Ian', tipo: 'persona' });
      const operacion = gastoDePrueba({
        clase: 'pago_dividido',
        movimientos: [
          { cuentaId: escenario.ids.tarjeta, monto: centavos(-500_000n) },
          { cuentaId: escenario.ids.gastos, monto: centavos(250_000n) },
          { cuentaId: ian.id, monto: centavos(250_000n) },
        ],
        movimientosPresupuesto: [
          { sobreId: escenario.ids.comida, monto: centavos(-250_000n), clase: 'gasto' },
          { sobreId: escenario.ids.porRepartir, monto: centavos(-250_000n), clase: 'prestamo' },
          { sobreId: escenario.ids.pagoTarjeta, monto: centavos(500_000n), clase: 'tarjeta' },
        ],
      });
      const transaccionId = await escenario.repos.operaciones.guardar(operacion);
      const leida = await escenario.repos.operaciones.leer(escenario.usuarioId, transaccionId);

      expect(leida).toMatchObject({ clase: 'pago_dividido', revertida: false });
      expect(leida?.movimientos).toHaveLength(3);
      expect(leida?.movimientos).toEqual(expect.arrayContaining([...operacion.movimientos]));
      expect(leida?.movimientosPresupuesto).toEqual(expect.arrayContaining([...operacion.movimientosPresupuesto]));
    });

    it('operaciones: encuentra una transacción por su clave, con su clase y periodo, solo para su dueño', async () => {
      const operacion = gastoDePrueba();
      const transaccionId = await escenario.repos.operaciones.guardar(operacion);
      const clave = operacion.claveIdempotencia ?? '';

      expect(await escenario.repos.operaciones.buscarPorClave(escenario.usuarioId, clave)).toEqual({
        transaccionId,
        clase: 'gasto',
        periodoId: escenario.ids.periodoAbierto,
        capturaTardia: false,
      });
      expect(await escenario.repos.operaciones.buscarPorClave(escenario.otroUsuarioId, clave)).toBeNull();
    });

    it('operaciones: dos guardados simultáneos con la misma clave dan la misma transacción', async () => {
      const operacion = gastoDePrueba();
      const [primera, segunda] = await Promise.all([
        escenario.repos.operaciones.guardar(operacion),
        escenario.repos.operaciones.guardar(operacion),
      ]);

      expect(segunda).toBe(primera);
    });

    it('operaciones: una captura tardía queda marcada al buscarla por su clave', async () => {
      const operacion = gastoDePrueba({ fecha: '2025-05-20' });
      await escenario.repos.operaciones.guardar(operacion);

      expect(
        await escenario.repos.operaciones.buscarPorClave(escenario.usuarioId, operacion.claveIdempotencia ?? ''),
      ).toMatchObject({ periodoId: escenario.ids.periodoAbierto, capturaTardia: true });
    });

    it('operaciones: otro usuario no puede leer una transacción ajena', async () => {
      const transaccionId = await escenario.repos.operaciones.guardar(gastoDePrueba());
      expect(await escenario.repos.operaciones.leer(escenario.otroUsuarioId, transaccionId)).toBeNull();
    });

    it('operaciones: una operación que no cuadra se rechaza y no deja nada guardado', async () => {
      const descuadrada = gastoDePrueba({
        movimientos: [
          { cuentaId: escenario.ids.debito, monto: centavos(-100n) },
          { cuentaId: escenario.ids.gastos, monto: centavos(99n) },
        ],
      });

      await expect(escenario.repos.operaciones.guardar(descuadrada)).rejects.toThrow();
      expect(
        await escenario.repos.operaciones.buscarPorClave(escenario.usuarioId, descuadrada.claveIdempotencia ?? ''),
      ).toBeNull();
    });

    it('operaciones: se rechaza un gasto con débito cuyos sobres no bajan lo mismo que el débito', async () => {
      const sinSobre = gastoDePrueba({ movimientosPresupuesto: [] });

      await expect(escenario.repos.operaciones.guardar(sinSobre)).rejects.toThrow();
      expect(await escenario.repos.operaciones.buscarPorClave(escenario.usuarioId, sinSobre.claveIdempotencia ?? '')).toBeNull();
    });

    it('operaciones: guardar en un periodo cerrado se rechaza con PERIODO_CERRADO y no deja nada', async () => {
      const operacion = gastoDePrueba({ periodoId: escenario.ids.periodoCerrado, fecha: '2025-05-20' });

      await expect(escenario.repos.operaciones.guardar(operacion)).rejects.toMatchObject({ codigo: 'PERIODO_CERRADO' });
      expect(await escenario.repos.operaciones.buscarPorClave(escenario.usuarioId, operacion.claveIdempotencia ?? '')).toBeNull();
    });

    it('operaciones: una transacción revertida queda marcada y no se revierte dos veces', async () => {
      const original = gastoDePrueba();
      const transaccionId = await escenario.repos.operaciones.guardar(original);
      const reversa = gastoDePrueba({
        clase: 'reversa',
        revierteId: transaccionId,
        movimientos: original.movimientos.map((movimiento) => ({ ...movimiento, monto: negar(movimiento.monto) })),
        movimientosPresupuesto: original.movimientosPresupuesto.map((movimiento) => ({
          ...movimiento,
          monto: negar(movimiento.monto),
        })),
      });
      await escenario.repos.operaciones.guardar(reversa);

      expect(await escenario.repos.operaciones.leer(escenario.usuarioId, transaccionId)).toMatchObject({ revertida: true });
      await expect(escenario.repos.operaciones.guardar({ ...reversa, claveIdempotencia: randomUUID() })).rejects.toThrow();
    });

    it('operaciones: las recientes vienen de la más nueva a la más vieja, con sus cuentas, sin revertidas ni reversas', async () => {
      const ultimoDia = FECHAS_DEL_ESCENARIO.periodoAbierto.termina;
      const vieja = await escenario.repos.operaciones.guardar(gastoDePrueba({ fecha: ultimoDia, descripcion: 'Vieja' }));
      const nueva = await escenario.repos.operaciones.guardar(gastoDePrueba({ fecha: ultimoDia, descripcion: 'Nueva' }));
      const original = gastoDePrueba({ fecha: ultimoDia, descripcion: 'Revertida' });
      const revertida = await escenario.repos.operaciones.guardar(original);
      await escenario.repos.operaciones.guardar(
        gastoDePrueba({
          fecha: ultimoDia,
          clase: 'reversa',
          revierteId: revertida,
          movimientos: original.movimientos.map((movimiento) => ({ ...movimiento, monto: negar(movimiento.monto) })),
          movimientosPresupuesto: original.movimientosPresupuesto.map((movimiento) => ({
            ...movimiento,
            monto: negar(movimiento.monto),
          })),
        }),
      );

      const recientes = await escenario.repos.operaciones.recientes(escenario.usuarioId, 2);

      expect(recientes.map((reciente) => reciente.transaccionId)).toEqual([nueva, vieja]);
      expect(recientes[0]).toMatchObject({ fecha: ultimoDia, descripcion: 'Nueva', clase: 'gasto' });
      expect(recientes[0]?.lineas).toContainEqual(
        expect.objectContaining({ cuentaId: escenario.ids.gastos, tipo: 'gasto', esSistema: true, monto: MONTO_ENORME }),
      );
      expect(await escenario.repos.operaciones.recientes(escenario.otroUsuarioId, 10)).not.toContainEqual(
        expect.objectContaining({ transaccionId: nueva }),
      );
    });

    it('cuentas: lo movido en un periodo por tipo de cuenta suma solo ese periodo y ese usuario', async () => {
      const antes = await escenario.repos.cuentas.movidoEnPeriodo(escenario.usuarioId, escenario.ids.periodoAbierto, ['gasto']);
      await escenario.repos.operaciones.guardar(
        gastoDePrueba({
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-700n) },
            { cuentaId: escenario.ids.gastos, monto: centavos(700n) },
          ],
          movimientosPresupuesto: [{ sobreId: escenario.ids.comida, monto: centavos(-700n), clase: 'gasto' }],
        }),
      );
      const despues = await escenario.repos.cuentas.movidoEnPeriodo(escenario.usuarioId, escenario.ids.periodoAbierto, ['gasto']);

      expect(despues - antes).toBe(700n);
      expect(
        await escenario.repos.cuentas.movidoEnPeriodo(escenario.otroUsuarioId, escenario.ids.periodoAbierto, ['gasto']),
      ).toBe(0n);
      expect(await escenario.repos.cuentas.movidoEnPeriodo(escenario.usuarioId, 'no-existe', ['gasto'])).toBe(0n);
    });

    function devolucionDePrueba(compraId: string, monto: bigint): OperacionNueva {
      return gastoDePrueba({
        clase: 'devolucion',
        relacionadaId: compraId,
        movimientos: [
          { cuentaId: escenario.ids.gastos, monto: centavos(-monto) },
          { cuentaId: escenario.ids.debito, monto: centavos(monto) },
        ],
        movimientosPresupuesto: [{ sobreId: escenario.ids.comida, monto: centavos(monto), clase: 'gasto' }],
      });
    }

    it('operaciones: una devolución queda ligada a su compra, aparece en lo devuelto y marca la compra', async () => {
      const compraId = await escenario.repos.operaciones.guardar(gastoDePrueba());
      const antes = await escenario.repos.operaciones.leer(escenario.usuarioId, compraId);
      await escenario.repos.operaciones.guardar(devolucionDePrueba(compraId, 300n));

      expect(antes).toMatchObject({ conDevoluciones: false });
      expect(await escenario.repos.operaciones.leer(escenario.usuarioId, compraId)).toMatchObject({ conDevoluciones: true });
      expect(await escenario.repos.operaciones.loDevuelto(escenario.usuarioId, compraId)).toEqual({
        movimientos: [
          { cuentaId: escenario.ids.gastos, monto: -300n },
          { cuentaId: escenario.ids.debito, monto: 300n },
        ],
        movimientosPresupuesto: [{ sobreId: escenario.ids.comida, monto: 300n, clase: 'gasto' }],
      });
    });

    it('operaciones: lo devuelto de una compra no se ve desde otro usuario ni con un id mal formado', async () => {
      const compraId = await escenario.repos.operaciones.guardar(gastoDePrueba());
      await escenario.repos.operaciones.guardar(devolucionDePrueba(compraId, 300n));
      const vacio = { movimientos: [], movimientosPresupuesto: [] };

      expect(await escenario.repos.operaciones.loDevuelto(escenario.otroUsuarioId, compraId)).toEqual(vacio);
      expect(await escenario.repos.operaciones.loDevuelto(escenario.usuarioId, 'no-es-uuid')).toEqual(vacio);
    });

    it('periodos (en orden, al final): cerrar recibe los saldos, guarda el cierre, lo deja cerrado y abre el siguiente', async () => {
      const antes = await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida);
      let recibidos: readonly SobreAlCierre[] = [];
      const resultado = await escenario.repos.periodos.cerrar({
        usuarioId: escenario.usuarioId,
        periodoId: escenario.ids.periodoAbierto,
        calcularMovimientos: (saldos) => {
          recibidos = saldos;
          return asignacion(300n);
        },
        siguiente: { nombre: 'Julio 2025', ...FECHAS_DEL_ESCENARIO.periodoSiguiente },
      });
      periodoSiguienteId = resultado.siguiente.id;

      expect(resultado.movimientos).toBe(2);
      expect(resultado.siguiente).toMatchObject({ ...FECHAS_DEL_ESCENARIO.periodoSiguiente, cerrado: false });
      expect((await escenario.repos.periodos.listar(escenario.usuarioId)).at(-1)).toMatchObject({
        id: periodoSiguienteId,
        nombre: 'Julio 2025',
      });
      expect(recibidos.find((saldo) => saldo.sobreId === escenario.ids.comida)?.saldo).toBe(antes);
      expect((await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida)) - antes).toBe(300n);
      expect(await escenario.repos.periodos.buscar(escenario.usuarioId, escenario.ids.periodoAbierto)).toMatchObject({
        cerrado: true,
      });
    });

    it('periodos (en orden, al final): cerrar un periodo ya cerrado se rechaza y no guarda nada', async () => {
      const antes = await saldoEn(escenario.ids.periodoCerrado, escenario.ids.comida);

      await expect(
        escenario.repos.periodos.cerrar({
          usuarioId: escenario.usuarioId,
          periodoId: escenario.ids.periodoCerrado,
          calcularMovimientos: () => asignacion(300n),
          siguiente: { nombre: 'Otro', inicia: '2030-01-01', termina: '2030-01-31' },
        }),
      ).rejects.toMatchObject({ codigo: 'PERIODO_YA_CERRADO' });
      expect(await saldoEn(escenario.ids.periodoCerrado, escenario.ids.comida)).toBe(antes);
    });

    it('presupuesto (en orden, al final): los saldos hasta un periodo no incluyen movimientos de periodos posteriores', async () => {
      const antes = await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida);
      await escenario.repos.presupuesto.guardarMovimientos({
        usuarioId: escenario.usuarioId,
        claveIdempotencia: null,
        periodoId: periodoSiguienteId,
        fecha: '2025-07-20',
        movimientos: asignacion(700n),
      });

      expect(await saldoEn(escenario.ids.periodoAbierto, escenario.ids.comida)).toBe(antes);
      expect(await saldoEn(periodoSiguienteId, escenario.ids.comida)).toBe(antes + 700n);
      const hastaJunio = await escenario.repos.presupuesto.movimientosHasta(escenario.usuarioId, escenario.ids.periodoAbierto);
      expect(hastaJunio.some((movimiento) => movimiento.periodoId === periodoSiguienteId)).toBe(false);
    });

    it('cuentas (en orden, al final): lo gastado en el periodo siguiente no se suma al periodo pedido', async () => {
      await escenario.repos.operaciones.guardar(
        gastoDePrueba({
          fecha: '2025-07-20',
          periodoId: periodoSiguienteId,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-9900n) },
            { cuentaId: chucheriasId, monto: centavos(9900n) },
          ],
          movimientosPresupuesto: [{ sobreId: gastosLibresId, monto: centavos(-9900n), clase: 'gasto' }],
        }),
      );

      const enJunio = await escenario.repos.cuentas.gastadoPorCategoria(escenario.usuarioId, escenario.ids.periodoAbierto);
      const enJulio = await escenario.repos.cuentas.gastadoPorCategoria(escenario.usuarioId, periodoSiguienteId);

      expect(enJunio.find((categoria) => categoria.id === chucheriasId)?.gastado).toBe(5000n);
      expect(enJulio.find((categoria) => categoria.id === chucheriasId)?.gastado).toBe(9900n);
    });
    function enJulio(cambios: Partial<OperacionNueva> = {}): OperacionNueva {
      return gastoDePrueba({ fecha: '2025-07-20', periodoId: periodoSiguienteId, ...cambios });
    }

    function marca(): string {
      return `m${randomUUID().slice(0, 8)}`;
    }

    function filtroDeHistorial(cambios: Partial<FiltroDelHistorial> = {}): FiltroDelHistorial {
      return {
        clases: null,
        conTransacciones: true,
        conSobres: true,
        periodoId: null,
        cuentaId: null,
        sobreId: null,
        buscar: null,
        antesDe: null,
        ...cambios,
      };
    }

    async function gastoEnCategoriaNueva(descripcion: string, monto: bigint, extra: Partial<OperacionNueva> = {}) {
      const categoria = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: marca(), tipo: 'gasto' });
      const sobre = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: marca(),
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
      });
      const transaccionId = await escenario.repos.operaciones.guardar(
        enJulio({
          descripcion,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-monto) },
            { cuentaId: categoria.id, monto: centavos(monto), notas: 'Para el cumpleaños de Iñaki' },
          ],
          movimientosPresupuesto: [{ sobreId: sobre.id, monto: centavos(-monto), clase: 'gasto' }],
          ...extra,
        }),
      );
      return { transaccionId, categoriaId: categoria.id, sobreId: sobre.id };
    }

    it('historial: da lo más reciente primero y el cursor sigue donde quedó sin repetir', async () => {
      const etiqueta = marca();
      await gastoEnCategoriaNueva(`${etiqueta} uno`, 100n, { fecha: '2025-07-16' });
      await gastoEnCategoriaNueva(`${etiqueta} dos`, 200n, { fecha: '2025-07-18' });
      await gastoEnCategoriaNueva(`${etiqueta} tres`, 300n, { fecha: '2025-07-18' });

      const primera = await escenario.repos.historial.pagina(escenario.usuarioId, filtroDeHistorial({ buscar: etiqueta }), 2);
      const ultima = primera.at(-1);
      const segunda =
        ultima === undefined
          ? []
          : await escenario.repos.historial.pagina(
              escenario.usuarioId,
              filtroDeHistorial({ buscar: etiqueta, antesDe: { fecha: ultima.fecha, creada: ultima.creada, id: ultima.id } }),
              2,
            );

      expect(primera.map((entrada) => entrada.origen === 'transaccion' && entrada.descripcion)).toEqual([
        `${etiqueta} tres`,
        `${etiqueta} dos`,
      ]);
      expect(segunda.map((entrada) => entrada.origen === 'transaccion' && entrada.descripcion)).toEqual([`${etiqueta} uno`]);
    });

    it('historial: busca sin importar acentos ni mayúsculas en descripción, notas de la parte y nombres', async () => {
      const etiqueta = marca();
      const { transaccionId } = await gastoEnCategoriaNueva(`Café de ${etiqueta}`, 150n);

      const porDescripcion = await escenario.repos.historial.pagina(
        escenario.usuarioId,
        filtroDeHistorial({ buscar: textoParaBuscar(`CAFE DE ${etiqueta}`) }),
        10,
      );
      const porNotaDeLaParte = await escenario.repos.historial.pagina(
        escenario.usuarioId,
        filtroDeHistorial({ buscar: textoParaBuscar('cumpleaños de inaki') }),
        100,
      );

      expect(porDescripcion.map((entrada) => entrada.id)).toEqual([transaccionId]);
      expect(porNotaDeLaParte.map((entrada) => entrada.id)).toContain(transaccionId);
    });

    it('historial: los movimientos entre sobres salen como grupo y se filtran por sobre', async () => {
      const sobre = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: marca(),
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
      });
      const grupoId = await escenario.repos.presupuesto.guardarMovimientos({
        usuarioId: escenario.usuarioId,
        claveIdempotencia: null,
        periodoId: periodoSiguienteId,
        fecha: '2025-07-21',
        movimientos: [
          { sobreId: escenario.ids.porRepartir, monto: centavos(-400n), clase: 'asignacion' },
          { sobreId: sobre.id, monto: centavos(400n), clase: 'asignacion' },
        ],
      });

      const delSobre = await escenario.repos.historial.pagina(escenario.usuarioId, filtroDeHistorial({ sobreId: sobre.id }), 10);

      expect(delSobre).toHaveLength(1);
      expect(delSobre[0]).toMatchObject({ origen: 'sobres', id: grupoId, clase: 'asignacion', fecha: '2025-07-21' });
      const grupo = await escenario.repos.historial.grupoDeSobres(escenario.usuarioId, grupoId);
      expect(grupo?.sobres.find((linea) => linea.sobreId === sobre.id)?.monto).toBe(400n);
    });

    it('historial: filtra por clase y por cuenta, y deja fuera los grupos al filtrar por cuenta', async () => {
      const etiqueta = marca();
      const { transaccionId } = await gastoEnCategoriaNueva(etiqueta, 120n);

      const deIngresos = await escenario.repos.historial.pagina(
        escenario.usuarioId,
        filtroDeHistorial({ buscar: etiqueta, clases: ['ingreso'] }),
        10,
      );
      const delDebito = await escenario.repos.historial.pagina(
        escenario.usuarioId,
        filtroDeHistorial({ cuentaId: escenario.ids.debito, conSobres: false }),
        100,
      );

      expect(deIngresos).toEqual([]);
      expect(delDebito.map((entrada) => entrada.id)).toContain(transaccionId);
      expect(delDebito.every((entrada) => entrada.origen === 'transaccion')).toBe(true);
    });

    it('historial: lo revertido sale marcado como deshecho y la reversa no aparece en la lista', async () => {
      const etiqueta = marca();
      const { transaccionId, categoriaId, sobreId } = await gastoEnCategoriaNueva(etiqueta, 90n);
      await escenario.repos.operaciones.guardar(
        enJulio({
          descripcion: `Reversa ${etiqueta}`,
          clase: 'reversa',
          revierteId: transaccionId,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(90n) },
            { cuentaId: categoriaId, monto: centavos(-90n) },
          ],
          movimientosPresupuesto: [{ sobreId, monto: centavos(90n), clase: 'gasto' }],
        }),
      );

      const lista = await escenario.repos.historial.pagina(escenario.usuarioId, filtroDeHistorial({ buscar: etiqueta }), 10);

      expect(lista.map((entrada) => entrada.id)).toEqual([transaccionId]);
      const detalle = await escenario.repos.historial.transaccion(escenario.usuarioId, transaccionId);
      expect(detalle?.deshecha).toBe(true);
      expect(detalle?.cuentas.find((linea) => linea.cuentaId === categoriaId)?.notas).toBe('Para el cumpleaños de Iñaki');
    });

    it('historial: cada línea trae su número de parte y lo deshecho trae la fecha de su reversa', async () => {
      const etiqueta = marca();
      const categoria = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: marca(), tipo: 'gasto' });
      const sobre = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: marca(),
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
      });
      const transaccionId = await escenario.repos.operaciones.guardar(
        enJulio({
          descripcion: etiqueta,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-70n) },
            { cuentaId: categoria.id, monto: centavos(70n), parte: 0 },
          ],
          movimientosPresupuesto: [{ sobreId: sobre.id, monto: centavos(-70n), clase: 'gasto', parte: 0 }],
        }),
      );
      await escenario.repos.operaciones.guardar(
        enJulio({
          descripcion: `Reversa ${etiqueta}`,
          fecha: '2025-07-19',
          clase: 'reversa',
          revierteId: transaccionId,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(70n) },
            { cuentaId: categoria.id, monto: centavos(-70n) },
          ],
          movimientosPresupuesto: [{ sobreId: sobre.id, monto: centavos(70n), clase: 'gasto' }],
        }),
      );

      const detalle = await escenario.repos.historial.transaccion(escenario.usuarioId, transaccionId);

      expect(detalle?.deshechaEn).toBe('2025-07-19');
      expect(detalle?.cuentas.map((linea) => [linea.cuentaId, linea.parte])).toEqual(
        expect.arrayContaining([
          [escenario.ids.debito, null],
          [categoria.id, 0],
        ]),
      );
      expect(detalle?.sobres).toEqual([expect.objectContaining({ sobreId: sobre.id, parte: 0 })]);
    });

    it('operaciones: una corrección guarda la reversa del original y la nueva ligada a él en una sola operación', async () => {
      const etiqueta = marca();
      const { transaccionId, categoriaId, sobreId } = await gastoEnCategoriaNueva(etiqueta, 90n);
      const correccionId = await escenario.repos.operaciones.guardar(
        enJulio({
          descripcion: `Corregido ${etiqueta}`,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-70n) },
            { cuentaId: categoriaId, monto: centavos(70n) },
          ],
          movimientosPresupuesto: [{ sobreId, monto: centavos(-70n), clase: 'gasto' }],
          corrige: {
            transaccionId,
            descripcion: `Reversa: ${etiqueta}`,
            movimientos: [
              { cuentaId: escenario.ids.debito, monto: centavos(90n) },
              { cuentaId: categoriaId, monto: centavos(-90n) },
            ],
            movimientosPresupuesto: [{ sobreId, monto: centavos(90n), clase: 'gasto' }],
          },
        }),
      );

      expect(await escenario.repos.operaciones.leer(escenario.usuarioId, transaccionId)).toMatchObject({ revertida: true });
      expect(await escenario.repos.historial.transaccion(escenario.usuarioId, transaccionId)).toMatchObject({
        deshecha: true,
        corregidaPorId: correccionId,
      });
      expect(await escenario.repos.historial.transaccion(escenario.usuarioId, correccionId)).toMatchObject({
        corrigeId: transaccionId,
        corregidaPorId: null,
      });
    });

    it('operaciones: si la corrección falla no queda guardada ni la reversa del original', async () => {
      const etiqueta = marca();
      const { transaccionId, categoriaId, sobreId } = await gastoEnCategoriaNueva(etiqueta, 90n);
      const descuadrada = enJulio({
        descripcion: `Mal ${etiqueta}`,
        movimientos: [
          { cuentaId: escenario.ids.debito, monto: centavos(-70n) },
          { cuentaId: categoriaId, monto: centavos(60n) },
        ],
        movimientosPresupuesto: [{ sobreId, monto: centavos(-70n), clase: 'gasto' }],
        corrige: {
          transaccionId,
          descripcion: `Reversa: ${etiqueta}`,
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(90n) },
            { cuentaId: categoriaId, monto: centavos(-90n) },
          ],
          movimientosPresupuesto: [{ sobreId, monto: centavos(90n), clase: 'gasto' }],
        },
      });

      await expect(escenario.repos.operaciones.guardar(descuadrada)).rejects.toThrow();
      expect(await escenario.repos.operaciones.leer(escenario.usuarioId, transaccionId)).toMatchObject({ revertida: false });
    });

    it('historial: no da transacciones ni grupos de otro usuario', async () => {
      const { transaccionId } = await gastoEnCategoriaNueva(marca(), 80n);

      expect(await escenario.repos.historial.transaccion(escenario.otroUsuarioId, transaccionId)).toBeNull();
      expect(await escenario.repos.historial.transaccion(escenario.usuarioId, 'no-existe')).toBeNull();
    });

    it('cuentas: editar renombra y pone ícono; archivar la esconde, libera el nombre y se ve con incluirArchivados', async () => {
      const nombre = marca();
      const cuenta = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre, tipo: 'efectivo' });
      await escenario.repos.cuentas.editar(escenario.usuarioId, cuenta.id, { nombre: `${nombre} nuevo`, icono: '🐷' });
      await escenario.repos.cuentas.editar(escenario.usuarioId, cuenta.id, { archivada: true });
      const otra = await escenario.repos.cuentas.crear({
        usuarioId: escenario.usuarioId,
        nombre: `${nombre} nuevo`,
        tipo: 'efectivo',
      });

      const activas = await escenario.repos.cuentas.listar(escenario.usuarioId);
      const todas = await escenario.repos.cuentas.listar(escenario.usuarioId, { incluirArchivados: true });

      expect(activas.map((encontrada) => encontrada.id)).toContain(otra.id);
      expect(activas.map((encontrada) => encontrada.id)).not.toContain(cuenta.id);
      expect(todas).toContainEqual(expect.objectContaining({ id: cuenta.id, icono: '🐷', archivada: true }));
      await expect(escenario.repos.cuentas.editar(escenario.usuarioId, cuenta.id, { archivada: false })).rejects.toBeInstanceOf(
        NombreRepetido,
      );
    });

    it('cuentas: no se archiva con saldo, no se elimina con movimientos y sin movimientos sí se elimina', async () => {
      const conSaldo = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: marca(), tipo: 'efectivo' });
      const vacia = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: marca(), tipo: 'efectivo' });
      await escenario.repos.operaciones.guardar(
        enJulio({
          clase: 'transferencia',
          movimientos: [
            { cuentaId: escenario.ids.debito, monto: centavos(-500n) },
            { cuentaId: conSaldo.id, monto: centavos(500n) },
          ],
          movimientosPresupuesto: [],
        }),
      );

      await expect(escenario.repos.cuentas.editar(escenario.usuarioId, conSaldo.id, { archivada: true })).rejects.toBeInstanceOf(
        CuentaConSaldo,
      );
      await expect(escenario.repos.cuentas.eliminar(escenario.usuarioId, conSaldo.id)).rejects.toBeInstanceOf(TieneMovimientos);
      await escenario.repos.cuentas.eliminar(escenario.usuarioId, vacia.id);
      expect(await escenario.repos.cuentas.buscarAunqueArchivada(escenario.usuarioId, vacia.id)).toBeNull();
    });

    it('cuentas: una fuente de ingreso con movimientos sí se archiva', async () => {
      const fuente = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: marca(), tipo: 'ingreso' });
      await escenario.repos.operaciones.guardar(
        enJulio({
          clase: 'ingreso',
          movimientos: [
            { cuentaId: fuente.id, monto: centavos(-700n) },
            { cuentaId: escenario.ids.debito, monto: centavos(700n) },
          ],
          movimientosPresupuesto: [{ sobreId: escenario.ids.porRepartir, monto: centavos(700n), clase: 'ingreso' }],
        }),
      );

      await escenario.repos.cuentas.editar(escenario.usuarioId, fuente.id, { archivada: true });

      expect(await escenario.repos.cuentas.buscarAunqueArchivada(escenario.usuarioId, fuente.id)).toMatchObject({
        archivada: true,
      });
      const entradas = await escenario.repos.cuentas.movidoPorCuentaEnPeriodo(escenario.usuarioId, periodoSiguienteId, [
        'ingreso',
      ]);
      expect(entradas.get(fuente.id)).toBe(-700n);
    });

    it('cuentas: la cuenta de sistema Gastos no se renombra ni se archiva', async () => {
      await expect(
        escenario.repos.cuentas.editar(escenario.usuarioId, escenario.ids.gastos, { archivada: true }),
      ).rejects.toBeInstanceOf(CuentaDeSistema);
      await expect(
        escenario.repos.cuentas.editar(escenario.usuarioId, escenario.ids.gastos, { nombre: marca() }),
      ).rejects.toBeInstanceOf(CuentaDeSistema);
    });

    it('cuentas: renombrar o archivar una tarjeta hace lo mismo con su Pago de tarjeta', async () => {
      const nombre = marca();
      const tarjeta = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre, tipo: 'tarjeta' });
      await escenario.repos.cuentas.editar(escenario.usuarioId, tarjeta.id, { nombre: `${nombre} oro` });
      const pago = await escenario.repos.sobres.buscarPagoDeTarjeta(escenario.usuarioId, tarjeta.id);

      expect((await escenario.repos.sobres.listar(escenario.usuarioId)).find((sobre) => sobre.id === pago?.id)?.nombre).toBe(
        `Pago de ${nombre} oro`,
      );
      await escenario.repos.cuentas.editar(escenario.usuarioId, tarjeta.id, { archivada: true });
      expect((await escenario.repos.sobres.listar(escenario.usuarioId)).map((sobre) => sobre.id)).not.toContain(pago?.id);
    });

    it('sobres: guarda el emoji al crear, lo cambia al editar y se quita con null', async () => {
      const sobre = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: `Viaje ${randomUUID().slice(0, 8)}`,
        tipo: 'ahorro',
        montoObjetivo: centavos(0n),
        icono: '✈️',
      });
      const leer = async () => (await escenario.repos.sobres.listar(escenario.usuarioId)).find((s) => s.id === sobre.id)?.icono;

      expect(await leer()).toBe('✈️');
      await escenario.repos.sobres.editar(escenario.usuarioId, sobre.id, { icono: '🏖️' });
      expect(await leer()).toBe('🏖️');
      await escenario.repos.sobres.editar(escenario.usuarioId, sobre.id, { icono: null });
      expect(await leer()).toBeNull();
    });

    it('sobres: guarda la descripción al crear, la cambia al editar y se quita con null', async () => {
      const sobre = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre: `IA ${randomUUID().slice(0, 8)}`,
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
        descripcion: 'Claude y Antigravity',
      });
      const leer = async () =>
        (await escenario.repos.sobres.listar(escenario.usuarioId)).find((s) => s.id === sobre.id)?.descripcion;

      expect(await leer()).toBe('Claude y Antigravity');
      await escenario.repos.sobres.editar(escenario.usuarioId, sobre.id, { descripcion: 'Claude, Antigravity y Cursor' });
      expect(await leer()).toBe('Claude, Antigravity y Cursor');
      await escenario.repos.sobres.editar(escenario.usuarioId, sobre.id, { descripcion: null });
      expect(await leer()).toBeNull();
    });

    it('sobres: editar cambia nombre y meta; archivar pide saldo cero y libera el nombre', async () => {
      const nombre = marca();
      const sobre = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre,
        tipo: 'ahorro',
        montoObjetivo: centavos(0n),
      });
      await escenario.repos.sobres.editar(escenario.usuarioId, sobre.id, {
        nombre: `${nombre} 2`,
        montoObjetivo: centavos(9000n),
      });
      await escenario.repos.presupuesto.guardarMovimientos({
        usuarioId: escenario.usuarioId,
        claveIdempotencia: null,
        periodoId: periodoSiguienteId,
        fecha: '2025-07-22',
        movimientos: [
          { sobreId: escenario.ids.porRepartir, monto: centavos(-300n), clase: 'asignacion' },
          { sobreId: sobre.id, monto: centavos(300n), clase: 'asignacion' },
        ],
      });

      expect(await escenario.repos.sobres.listar(escenario.usuarioId)).toContainEqual(
        expect.objectContaining({ id: sobre.id, nombre: `${nombre} 2`, montoObjetivo: 9000n, archivado: false }),
      );
      await expect(escenario.repos.sobres.editar(escenario.usuarioId, sobre.id, { archivado: true })).rejects.toBeInstanceOf(
        SobreConSaldo,
      );
      await expect(escenario.repos.sobres.eliminar(escenario.usuarioId, sobre.id)).rejects.toBeInstanceOf(TieneMovimientos);
    });

    it('sobres: uno sin movimientos se archiva, deja libre el nombre y también se puede eliminar', async () => {
      const nombre = marca();
      const sobre = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre,
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
      });
      await escenario.repos.sobres.editar(escenario.usuarioId, sobre.id, { archivado: true });
      const otro = await escenario.repos.sobres.crear({
        usuarioId: escenario.usuarioId,
        nombre,
        tipo: 'gasto',
        montoObjetivo: centavos(0n),
      });

      expect(await escenario.repos.sobres.listar(escenario.usuarioId, { incluirArchivados: true })).toContainEqual(
        expect.objectContaining({ id: sobre.id, archivado: true }),
      );
      await escenario.repos.sobres.eliminar(escenario.usuarioId, sobre.id);
      expect(await escenario.repos.sobres.buscarAunqueArchivado(escenario.usuarioId, sobre.id)).toBeNull();
      expect(await escenario.repos.sobres.buscarAunqueArchivado(escenario.usuarioId, otro.id)).toMatchObject({
        archivado: false,
      });
    });

    it('sobres: Por repartir no se archiva ni se renombra', async () => {
      await expect(
        escenario.repos.sobres.editar(escenario.usuarioId, escenario.ids.porRepartir, { archivado: true }),
      ).rejects.toBeInstanceOf(SobreDeSistema);
      await expect(
        escenario.repos.sobres.editar(escenario.usuarioId, escenario.ids.porRepartir, { nombre: marca() }),
      ).rejects.toBeInstanceOf(SobreDeSistema);
    });
    it('cuentas de sistema: las de Ajuste existen una vez por usuario y no ocupan el nombre para una categoría', async () => {
      const deGasto = await escenario.repos.cuentas.buscarDeSistema(escenario.usuarioId, 'ajuste_gasto');
      const deIngreso = await escenario.repos.cuentas.buscarDeSistema(escenario.usuarioId, 'ajuste_ingreso');
      const otraVez = await escenario.repos.cuentas.buscarDeSistema(escenario.usuarioId, 'ajuste_gasto');
      const categoria = await escenario.repos.cuentas.crear({ usuarioId: escenario.usuarioId, nombre: 'Ajuste', tipo: 'gasto' });

      expect(deGasto.tipo).toBe('gasto');
      expect(deIngreso.tipo).toBe('ingreso');
      expect(otraVez.id).toBe(deGasto.id);
      expect(categoria.id).not.toBe(deGasto.id);
      expect(
        (await escenario.repos.cuentas.gastadoPorCategoria(escenario.usuarioId, escenario.ids.periodoAbierto)).find(
          (encontrada) => encontrada.id === deGasto.id,
        )?.sinCategoria,
      ).toBe(false);
    });
  });
}
