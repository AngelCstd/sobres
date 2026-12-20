import {
  type ColorDeCategoria,
  CuentaConSaldo,
  CuentaDeSistema,
  CuentaNoEncontrada,
  SobreConSaldo,
  SobreDeSistema,
  SobreNoEncontrado,
  TieneMovimientos,
  centavos,
  HayUnPeriodoAbierto,
  HayUnPeriodoAnteriorAbierto,
  type MovimientoPresupuestoBorrador,
  NombreDePagoDeTarjetaOcupado,
  NombreRepetido,
  MovimientoEntreSobresYaDeshecho,
  PeriodoCerrado,
  PeriodoNoContiguo,
  PeriodosSeSolapan,
  PeriodoYaCerrado,
  seSolapan,
  sigueAlAnterior,
  type SobreAlCierre,
} from '@presupuestos/dominio';
import type {
  Cuenta,
  MovimientoDeSobreGuardado,
  OperacionNueva,
  Periodo,
  PeriodoConNombre,
  Repositorios,
  Sobre,
  SobreDetallado,
} from '../index.js';
import { CUENTAS_DE_SISTEMA, type DefinicionDeCuentaDeSistema, rolPorDefecto } from '../cuentas-de-sistema.js';
import { crearHistorialEnMemoria } from './historial.js';

type DelUsuario<T> = T & { readonly usuarioId: string };

export interface DatosEnMemoria {
  readonly cuentas: readonly DelUsuario<Cuenta & { readonly nombre?: string; readonly esSistema?: boolean }>[];
  readonly sobres: readonly DelUsuario<Sobre & { readonly nombre?: string }>[];
  readonly periodos: readonly DelUsuario<Periodo & { readonly nombre?: string }>[];
  readonly diasDePago?: Readonly<Record<string, number>>;
  readonly hoy?: string;
}

export interface MovimientoPresupuestoGuardado extends MovimientoPresupuestoBorrador {
  readonly usuarioId: string;
  readonly periodoId: string;
  readonly grupoId: string;
  readonly fecha: string;
  readonly transaccionId: string | null;
}

export type OperacionEnMemoria = OperacionNueva & {
  readonly transaccionId: string;
};

export interface RepositoriosEnMemoria {
  readonly repos: Repositorios;
  readonly guardadas: readonly OperacionEnMemoria[];
  readonly presupuesto: readonly MovimientoPresupuestoGuardado[];
  readonly periodoCerrado: (periodoId: string) => boolean;
}

interface CuentaGuardada {
  readonly id: string;
  readonly usuarioId: string;
  readonly nombre: string;
  readonly tipo: Cuenta['tipo'];
  readonly esSistema: boolean;
  readonly rolDeSistema: DefinicionDeCuentaDeSistema['rol'] | null;
  readonly diaDeCorte: number | null;
  readonly diaLimite: number | null;
  readonly color: ColorDeCategoria | null;
  readonly icono: string | null;
  readonly esInversion: boolean;
  readonly oculta: boolean;
  readonly archivada: boolean;
}

interface SobreGuardado {
  readonly id: string;
  readonly usuarioId: string;
  readonly nombre: string;
  readonly tipo: Sobre['tipo'];
  readonly cuentaTarjetaId: string | null;
  readonly montoObjetivo: bigint;
  readonly icono: string | null;
  readonly descripcion: string | null;
  readonly archivado: boolean;
}

interface PeriodoGuardado {
  readonly id: string;
  readonly usuarioId: string;
  readonly nombre: string;
  readonly inicia: string;
  readonly termina: string;
  cerrado: boolean;
}

const TIPOS_DE_SISTEMA: ReadonlySet<Cuenta['tipo']> = new Set(['gasto', 'capital']);

function soloDe<T extends { readonly usuarioId: string }>(registros: readonly T[], usuarioId: string): T[] {
  return registros.filter((registro) => registro.usuarioId === usuarioId);
}

function comoError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

function intentar<T>(trabajo: () => T): Promise<T> {
  try {
    return Promise.resolve(trabajo());
  } catch (error) {
    return Promise.reject(comoError(error));
  }
}

function aCuenta(cuenta: CuentaGuardada): Cuenta {
  return { id: cuenta.id, tipo: cuenta.tipo };
}

function aSobre(sobre: SobreGuardado): Sobre {
  return {
    id: sobre.id,
    tipo: sobre.tipo,
    cuentaTarjetaId: sobre.cuentaTarjetaId,
  };
}

function aPeriodo(periodo: PeriodoGuardado): Periodo {
  return {
    id: periodo.id,
    inicia: periodo.inicia,
    termina: periodo.termina,
    cerrado: periodo.cerrado,
  };
}

function mismoNombre(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function sumar(montos: readonly bigint[]): bigint {
  return montos.reduce<bigint>((suma, monto) => suma + monto, 0n);
}

export function crearRepositoriosEnMemoria(datos: DatosEnMemoria): RepositoriosEnMemoria {
  const cuentas: CuentaGuardada[] = datos.cuentas.map((cuenta) => ({
    id: cuenta.id,
    usuarioId: cuenta.usuarioId,
    nombre: cuenta.nombre ?? cuenta.id,
    tipo: cuenta.tipo,
    esSistema: cuenta.esSistema ?? TIPOS_DE_SISTEMA.has(cuenta.tipo),
    rolDeSistema: (cuenta.esSistema ?? TIPOS_DE_SISTEMA.has(cuenta.tipo)) ? rolPorDefecto(cuenta.tipo) : null,
    diaDeCorte: null,
    diaLimite: null,
    color: null,
    icono: null,
    esInversion: false,
    oculta: false,
    archivada: false,
  }));
  const sobres: SobreGuardado[] = datos.sobres.map((sobre) => ({
    id: sobre.id,
    usuarioId: sobre.usuarioId,
    nombre: sobre.nombre ?? sobre.id,
    tipo: sobre.tipo,
    cuentaTarjetaId: sobre.cuentaTarjetaId,
    montoObjetivo: 0n,
    icono: null,
    descripcion: null,
    archivado: false,
  }));
  const periodos: PeriodoGuardado[] = datos.periodos.map((periodo) => ({
    id: periodo.id,
    usuarioId: periodo.usuarioId,
    nombre: periodo.nombre ?? periodo.id,
    inicia: periodo.inicia,
    termina: periodo.termina,
    cerrado: periodo.cerrado,
  }));
  const usuariosConPeriodoAbierto = periodos.filter((periodo) => !periodo.cerrado).map((periodo) => periodo.usuarioId);
  if (new Set(usuariosConPeriodoAbierto).size !== usuariosConPeriodoAbierto.length) {
    throw new Error(
      'Cada usuario puede tener un solo periodo abierto: deja abierto solo el más reciente en los datos de prueba.',
    );
  }
  const guardadas: OperacionEnMemoria[] = [];
  const gruposPorClave = new Map<string, string>();
  const reversasDeGrupo = new Map<
    string,
    { readonly reversaGrupoId: string; readonly fecha: string; readonly usuarioId: string }
  >();
  const presupuesto: MovimientoPresupuestoGuardado[] = [];
  let siguienteId = 1;
  const creadoEn = new Map<string, string>();

  function marcarCreacion(id: string): void {
    creadoEn.set(id, String(creadoEn.size + 1).padStart(10, '0'));
  }

  function nuevoId(prefijo: string): string {
    const id = `${prefijo}-${String(siguienteId)}`;
    siguienteId += 1;
    return id;
  }

  function periodoDe(usuarioId: string, periodoId: string): PeriodoGuardado | undefined {
    return soloDe(periodos, usuarioId).find((periodo) => periodo.id === periodoId);
  }

  function tipoDeCuenta(cuentaId: string): Cuenta['tipo'] | undefined {
    return cuentas.find((cuenta) => cuenta.id === cuentaId)?.tipo;
  }

  function validarPresupuesto(usuarioId: string, periodoId: string, movimientos: readonly MovimientoPresupuestoBorrador[]): void {
    const periodo = periodoDe(usuarioId, periodoId);
    if (periodo === undefined) {
      throw new Error('El periodo no es del usuario');
    }
    if (periodo.cerrado) {
      throw new PeriodoCerrado();
    }
    const propios = new Set(soloDe(sobres, usuarioId).map((sobre) => sobre.id));
    if (movimientos.some((movimiento) => !propios.has(movimiento.sobreId))) {
      throw new Error('El sobre no es del usuario');
    }
  }

  function apuntar(
    usuarioId: string,
    periodoId: string,
    grupoId: string,
    fecha: string,
    transaccionId: string | null,
    movimientos: readonly MovimientoPresupuestoBorrador[],
  ): void {
    presupuesto.push(
      ...movimientos.map((movimiento) => ({
        ...movimiento,
        usuarioId,
        periodoId,
        grupoId,
        fecha,
        transaccionId,
      })),
    );
  }

  function movimientosHasta(usuarioId: string, periodoId: string): MovimientoPresupuestoGuardado[] {
    const limite = periodoDe(usuarioId, periodoId);
    if (limite === undefined) {
      return [];
    }
    const iniciaPorPeriodo = new Map(soloDe(periodos, usuarioId).map((periodo) => [periodo.id, periodo.inicia]));
    return soloDe(presupuesto, usuarioId).filter((movimiento) => {
      const inicia = iniciaPorPeriodo.get(movimiento.periodoId);
      return inicia !== undefined && inicia <= limite.inicia;
    });
  }

  function devolucionesDe(usuarioId: string, transaccionId: string): OperacionEnMemoria[] {
    return soloDe(guardadas, usuarioId).filter((guardada) => guardada.relacionadaId === transaccionId);
  }

  function saldosHasta(usuarioId: string, periodoId: string): SobreAlCierre[] {
    const movimientos = movimientosHasta(usuarioId, periodoId);
    return soloDe(sobres, usuarioId)
      .filter((sobre) => movimientos.some((movimiento) => movimiento.sobreId === sobre.id))
      .map((sobre) => ({
        sobreId: sobre.id,
        tipo: sobre.tipo,
        saldo: centavos(
          sumar(movimientos.filter((movimiento) => movimiento.sobreId === sobre.id).map((movimiento) => movimiento.monto)),
        ),
      }));
  }

  function aGuardado(movimiento: MovimientoPresupuestoGuardado): MovimientoDeSobreGuardado {
    const operacion = guardadas.find((guardada) => guardada.transaccionId === movimiento.transaccionId);
    return {
      sobreId: movimiento.sobreId,
      periodoId: movimiento.periodoId,
      fecha: movimiento.fecha,
      clase: movimiento.clase,
      monto: movimiento.monto,
      transaccionId: movimiento.transaccionId,
      descripcion: operacion?.descripcion ?? null,
      notas: operacion?.notas ?? null,
    };
  }

  function exigirNombreLibre(
    registros: readonly {
      readonly id: string;
      readonly usuarioId: string;
      readonly nombre: string;
      readonly activo: boolean;
    }[],
    usuarioId: string,
    nombre: string,
    salvoId: string | null = null,
  ): void {
    if (
      soloDe(registros, usuarioId).some(
        (registro) => registro.activo && registro.id !== salvoId && mismoNombre(registro.nombre, nombre),
      )
    ) {
      throw new NombreRepetido();
    }
  }

  function cuentasActivas(): {
    id: string;
    usuarioId: string;
    nombre: string;
    activo: boolean;
  }[] {
    return cuentas.map((cuenta) => ({
      id: cuenta.id,
      usuarioId: cuenta.usuarioId,
      nombre: cuenta.nombre,
      activo: !cuenta.archivada && !cuenta.esSistema,
    }));
  }

  function sobresActivos(): {
    id: string;
    usuarioId: string;
    nombre: string;
    activo: boolean;
  }[] {
    return sobres.map((sobre) => ({
      id: sobre.id,
      usuarioId: sobre.usuarioId,
      nombre: sobre.nombre,
      activo: !sobre.archivado,
    }));
  }

  function saldoDeLaCuenta(cuentaId: string): bigint {
    return sumar(
      guardadas
        .flatMap((operacion) => operacion.movimientos)
        .filter((movimiento) => movimiento.cuentaId === cuentaId)
        .map((movimiento) => movimiento.monto),
    );
  }

  function saldoDelSobre(sobreId: string): bigint {
    return sumar(presupuesto.filter((movimiento) => movimiento.sobreId === sobreId).map((movimiento) => movimiento.monto));
  }

  function cuentaTieneMovimientos(cuentaId: string): boolean {
    return guardadas.some((operacion) => operacion.movimientos.some((movimiento) => movimiento.cuentaId === cuentaId));
  }

  function sobreTieneMovimientos(sobreId: string): boolean {
    return presupuesto.some((movimiento) => movimiento.sobreId === sobreId);
  }

  function asegurarCuentaDeSistema(usuarioId: string, definicion: DefinicionDeCuentaDeSistema): CuentaGuardada {
    const existe = soloDe(cuentas, usuarioId).find(
      (cuenta) => cuenta.esSistema && cuenta.tipo === definicion.tipo && cuenta.rolDeSistema === definicion.rol,
    );
    if (existe !== undefined) {
      return existe;
    }
    const nueva: CuentaGuardada = {
      id: nuevoId(definicion.nombre.toLowerCase()),
      usuarioId,
      nombre: definicion.nombre,
      tipo: definicion.tipo,
      esSistema: true,
      rolDeSistema: definicion.rol,
      diaDeCorte: null,
      diaLimite: null,
      color: null,
      icono: null,
      esInversion: false,
      oculta: false,
      archivada: false,
    };
    cuentas.push(nueva);
    return nueva;
  }

  function guardarOperacion(operacion: OperacionNueva): string {
    const conLaMismaClave = soloDe(guardadas, operacion.usuarioId).find(
      (guardada) => operacion.claveIdempotencia !== null && guardada.claveIdempotencia === operacion.claveIdempotencia,
    );
    if (conLaMismaClave !== undefined) {
      return conLaMismaClave.transaccionId;
    }
    const montos = operacion.movimientos.map((movimiento) => movimiento.monto);
    if (montos.length < 2 || sumar(montos) !== 0n) {
      throw new Error('La transacción no cuadra');
    }
    const efectivo = sumar(
      operacion.movimientos
        .filter((movimiento) => tipoDeCuenta(movimiento.cuentaId) === 'efectivo')
        .map((movimiento) => movimiento.monto),
    );
    if (efectivo !== sumar(operacion.movimientosPresupuesto.map((movimiento) => movimiento.monto))) {
      throw new Error('Los sobres no cuadran con el efectivo');
    }
    if (operacion.revierteId !== undefined && guardadas.some((guardada) => guardada.revierteId === operacion.revierteId)) {
      throw new Error('La transacción ya se había revertido');
    }
    validarPresupuesto(operacion.usuarioId, operacion.periodoId, operacion.movimientosPresupuesto);
    const transaccionId = `tx-${String(guardadas.length + 1)}`;
    apuntar(
      operacion.usuarioId,
      operacion.periodoId,
      transaccionId,
      operacion.fecha,
      transaccionId,
      operacion.movimientosPresupuesto,
    );
    guardadas.push({ ...operacion, transaccionId });
    marcarCreacion(transaccionId);
    return transaccionId;
  }

  function indiceDe(
    registros: readonly { readonly id: string; readonly usuarioId: string }[],
    usuarioId: string,
    id: string,
  ): number {
    return registros.findIndex((registro) => registro.id === id && registro.usuarioId === usuarioId);
  }

  const repos: Repositorios = {
    historial: crearHistorialEnMemoria({
      guardadas,
      presupuesto,
      creadoEn,
      reversasDeGrupo,
      cuenta: (cuentaId) => {
        const cuenta = cuentas.find((guardada) => guardada.id === cuentaId);
        return cuenta === undefined
          ? undefined
          : {
              nombre: cuenta.nombre,
              tipo: cuenta.tipo,
              esSistema: cuenta.esSistema,
              color: cuenta.color,
              icono: cuenta.icono,
            };
      },
      sobre: (sobreId) => {
        const sobre = sobres.find((guardado) => guardado.id === sobreId);
        return sobre === undefined ? undefined : { nombre: sobre.nombre, tipo: sobre.tipo };
      },
    }),
    perfiles: {
      diaDePago: (usuarioId) => Promise.resolve(datos.diasDePago?.[usuarioId] ?? 1),
      hoy: () => Promise.resolve(datos.hoy ?? '2025-06-20'),
      preparar: (usuarioId) =>
        intentar(() => {
          for (const definicion of Object.values(CUENTAS_DE_SISTEMA)) {
            asegurarCuentaDeSistema(usuarioId, definicion);
          }
          if (!soloDe(sobres, usuarioId).some((sobre) => sobre.tipo === 'por_repartir')) {
            sobres.push({
              id: nuevoId('por-repartir'),
              usuarioId,
              nombre: 'Por repartir',
              tipo: 'por_repartir',
              cuentaTarjetaId: null,
              montoObjetivo: 0n,
              icono: null,
              descripcion: null,
              archivado: false,
            });
          }
        }),
    },
    cuentas: {
      buscar: (usuarioId, cuentaId) => {
        const cuenta = soloDe(cuentas, usuarioId).find((candidata) => candidata.id === cuentaId && !candidata.archivada);
        return Promise.resolve(cuenta === undefined ? null : aCuenta(cuenta));
      },
      buscarDeSistema: (usuarioId, buscada) =>
        intentar(() => aCuenta(asegurarCuentaDeSistema(usuarioId, CUENTAS_DE_SISTEMA[buscada]))),
      crear: (nueva) =>
        intentar(() => {
          exigirNombreLibre(cuentasActivas(), nueva.usuarioId, nueva.nombre);
          const nombreDePago = `Pago de ${nueva.nombre}`;
          if (
            nueva.tipo === 'tarjeta' &&
            soloDe(sobres, nueva.usuarioId).some((sobre) => !sobre.archivado && mismoNombre(sobre.nombre, nombreDePago))
          ) {
            throw new NombreDePagoDeTarjetaOcupado();
          }
          const cuenta: CuentaGuardada = {
            id: nuevoId('cuenta'),
            ...nueva,
            esSistema: false,
            rolDeSistema: null,
            diaDeCorte: nueva.diaDeCorte ?? null,
            diaLimite: nueva.diaLimite ?? null,
            color: nueva.color ?? null,
            icono: nueva.icono ?? null,
            esInversion: nueva.esInversion ?? false,
            oculta: nueva.oculta ?? false,
            archivada: false,
          };
          cuentas.push(cuenta);
          if (nueva.tipo === 'tarjeta') {
            sobres.push({
              id: nuevoId('pago'),
              usuarioId: nueva.usuarioId,
              nombre: nombreDePago,
              tipo: 'pago_tarjeta',
              cuentaTarjetaId: cuenta.id,
              montoObjetivo: 0n,
              icono: null,
              descripcion: null,
              archivado: false,
            });
          }
          return aCuenta(cuenta);
        }),
      buscarAunqueArchivada: (usuarioId, cuentaId) => {
        const cuenta = soloDe(cuentas, usuarioId).find((candidata) => candidata.id === cuentaId);
        return Promise.resolve(
          cuenta === undefined
            ? null
            : {
                ...aCuenta(cuenta),
                esSistema: cuenta.esSistema,
                archivada: cuenta.archivada,
              },
        );
      },
      editar: (usuarioId, cuentaId, cambios) =>
        intentar(() => {
          const indice = indiceDe(cuentas, usuarioId, cuentaId);
          const cuenta = cuentas[indice];
          if (cuenta === undefined) {
            throw new CuentaNoEncontrada();
          }
          const cambiaNombre = cambios.nombre !== undefined && cambios.nombre !== cuenta.nombre;
          const cambiaArchivo = cambios.archivada !== undefined && cambios.archivada !== cuenta.archivada;
          if (cuenta.esSistema && (cambiaNombre || cambiaArchivo)) {
            throw new CuentaDeSistema();
          }
          const archivada = cambios.archivada ?? cuenta.archivada;
          const nombre = cambios.nombre ?? cuenta.nombre;
          if (!archivada) {
            exigirNombreLibre(cuentasActivas(), usuarioId, nombre, cuenta.id);
          }
          const pago = sobres.findIndex((sobre) => sobre.cuentaTarjetaId === cuenta.id);
          const sobreDePago = sobres[pago];
          if (archivada && !cuenta.archivada) {
            if (['efectivo', 'tarjeta', 'persona'].includes(cuenta.tipo) && saldoDeLaCuenta(cuenta.id) !== 0n) {
              throw new CuentaConSaldo();
            }
            if (sobreDePago !== undefined && saldoDelSobre(sobreDePago.id) !== 0n) {
              throw new SobreConSaldo();
            }
          }
          if (sobreDePago !== undefined) {
            const nombreDePago = cambios.nombre === undefined ? sobreDePago.nombre : `Pago de ${cambios.nombre}`;
            if (!archivada) {
              exigirNombreLibre(sobresActivos(), usuarioId, nombreDePago, sobreDePago.id);
            }
            sobres[pago] = {
              ...sobreDePago,
              nombre: nombreDePago,
              archivado: archivada,
            };
          }
          cuentas[indice] = {
            ...cuenta,
            nombre,
            archivada,
            icono: cambios.icono === undefined ? cuenta.icono : cambios.icono,
            color: cambios.color === undefined ? cuenta.color : cambios.color,
            oculta: cambios.oculta ?? cuenta.oculta,
          };
        }),
      eliminar: (usuarioId, cuentaId) =>
        intentar(() => {
          const indice = indiceDe(cuentas, usuarioId, cuentaId);
          const cuenta = cuentas[indice];
          if (cuenta === undefined) {
            throw new CuentaNoEncontrada();
          }
          const pago = sobres.findIndex((sobre) => sobre.cuentaTarjetaId === cuenta.id);
          const sobreDePago = sobres[pago];
          if (cuentaTieneMovimientos(cuenta.id) || (sobreDePago !== undefined && sobreTieneMovimientos(sobreDePago.id))) {
            throw new TieneMovimientos();
          }
          if (sobreDePago !== undefined) {
            sobres.splice(pago, 1);
          }
          cuentas.splice(indiceDe(cuentas, usuarioId, cuentaId), 1);
        }),
      movidoPorCuentaEnPeriodo: (usuarioId, periodoId, tipos) => {
        const delPeriodo = soloDe(guardadas, usuarioId)
          .filter((operacion) => operacion.periodoId === periodoId)
          .flatMap((operacion) => operacion.movimientos);
        return Promise.resolve(
          new Map(
            soloDe(cuentas, usuarioId)
              .filter((cuenta) => tipos.includes(cuenta.tipo))
              .map((cuenta) => [
                cuenta.id,
                centavos(
                  sumar(
                    delPeriodo.filter((movimiento) => movimiento.cuentaId === cuenta.id).map((movimiento) => movimiento.monto),
                  ),
                ),
              ]),
          ),
        );
      },
      buscarOCrearPorNombre: (usuarioId, tipo, nombre) =>
        intentar(() => {
          const existente = soloDe(cuentas, usuarioId).find(
            (cuenta) => !cuenta.esSistema && !cuenta.archivada && cuenta.tipo === tipo && mismoNombre(cuenta.nombre, nombre),
          );
          if (existente !== undefined) {
            return aCuenta(existente);
          }
          exigirNombreLibre(cuentasActivas(), usuarioId, nombre);
          const nueva: CuentaGuardada = {
            id: nuevoId('cuenta'),
            usuarioId,
            nombre,
            tipo,
            esSistema: false,
            rolDeSistema: null,
            diaDeCorte: null,
            diaLimite: null,
            color: null,
            icono: null,
            esInversion: false,
            oculta: false,
            archivada: false,
          };
          cuentas.push(nueva);
          return aCuenta(nueva);
        }),
      listar: (usuarioId, opciones = {}) =>
        Promise.resolve(
          soloDe(cuentas, usuarioId)
            .filter((cuenta) => !cuenta.esSistema && (opciones.incluirArchivados === true || !cuenta.archivada))
            .map((cuenta) => ({
              ...aCuenta(cuenta),
              nombre: cuenta.nombre,
              diaDeCorte: cuenta.diaDeCorte,
              diaLimite: cuenta.diaLimite,
              icono: cuenta.icono,
              esInversion: cuenta.esInversion,
              oculta: cuenta.oculta,
              archivada: cuenta.archivada,
              saldo: centavos(
                sumar(
                  soloDe(guardadas, usuarioId)
                    .flatMap((operacion) => operacion.movimientos)
                    .filter((movimiento) => movimiento.cuentaId === cuenta.id)
                    .map((movimiento) => movimiento.monto),
                ),
              ),
            })),
        ),
      cambiarDiasDeTarjeta: (usuarioId, cuentaId, dias) => {
        const indice = cuentas.findIndex((cuenta) => cuenta.usuarioId === usuarioId && cuenta.id === cuentaId);
        const cuenta = cuentas[indice];
        if (cuenta === undefined) {
          return Promise.reject(new CuentaNoEncontrada());
        }
        cuentas[indice] = { ...cuenta, ...dias };
        return Promise.resolve();
      },
      movimientos: (usuarioId, cuentaId) =>
        Promise.resolve(
          soloDe(guardadas, usuarioId)
            .flatMap((operacion) =>
              operacion.movimientos
                .filter((movimiento) => movimiento.cuentaId === cuentaId)
                .map((movimiento) => ({
                  transaccionId: operacion.transaccionId,
                  fecha: operacion.fecha,
                  descripcion: operacion.descripcion,
                  notas: operacion.notas,
                  notasDeLaParte: movimiento.notas ?? null,
                  clase: operacion.clase,
                  monto: movimiento.monto,
                })),
            )
            .sort((a, b) => b.fecha.localeCompare(a.fecha)),
        ),
      movidoEnPeriodo: (usuarioId, periodoId, tipos) =>
        Promise.resolve(
          centavos(
            sumar(
              soloDe(guardadas, usuarioId)
                .filter((operacion) => operacion.periodoId === periodoId)
                .flatMap((operacion) => operacion.movimientos)
                .filter((movimiento) =>
                  cuentas.some((cuenta) => cuenta.id === movimiento.cuentaId && tipos.includes(cuenta.tipo)),
                )
                .map((movimiento) => movimiento.monto),
            ),
          ),
        ),
      gastadoPorCategoria: (usuarioId, periodoId) =>
        Promise.resolve(
          soloDe(cuentas, usuarioId)
            .filter((cuenta) => cuenta.tipo === 'gasto')
            .map((cuenta) => ({
              id: cuenta.id,
              nombre: cuenta.nombre,
              sinCategoria: cuenta.rolDeSistema === 'sin_categoria',
              color: cuenta.color,
              icono: cuenta.icono,
              archivada: cuenta.archivada,
              gastado: centavos(
                sumar(
                  soloDe(guardadas, usuarioId)
                    .filter((operacion) => operacion.periodoId === periodoId)
                    .flatMap((operacion) => operacion.movimientos)
                    .filter((movimiento) => movimiento.cuentaId === cuenta.id)
                    .map((movimiento) => movimiento.monto),
                ),
              ),
            })),
        ),
    },
    sobres: {
      buscar: (usuarioId, sobreId) => {
        const sobre = soloDe(sobres, usuarioId).find((candidato) => candidato.id === sobreId && !candidato.archivado);
        return Promise.resolve(sobre === undefined ? null : aSobre(sobre));
      },
      buscarPagoDeTarjeta: (usuarioId, cuentaTarjetaId) => {
        const sobre = soloDe(sobres, usuarioId).find(
          (candidato) => candidato.tipo === 'pago_tarjeta' && candidato.cuentaTarjetaId === cuentaTarjetaId,
        );
        return Promise.resolve(sobre === undefined ? null : aSobre(sobre));
      },
      buscarPorRepartir: (usuarioId) => {
        const sobre = soloDe(sobres, usuarioId).find((candidato) => candidato.tipo === 'por_repartir');
        return sobre === undefined ? Promise.reject(new Error('Falta el sobre Por repartir')) : Promise.resolve(aSobre(sobre));
      },
      crear: (nuevo) =>
        intentar(() => {
          exigirNombreLibre(sobresActivos(), nuevo.usuarioId, nuevo.nombre);
          const sobre: SobreGuardado = {
            id: nuevoId('sobre'),
            ...nuevo,
            icono: nuevo.icono ?? null,
            descripcion: nuevo.descripcion ?? null,
            cuentaTarjetaId: null,
            archivado: false,
          };
          sobres.push(sobre);
          return aSobre(sobre);
        }),
      listar: (usuarioId, opciones = {}) =>
        Promise.resolve(
          soloDe(sobres, usuarioId)
            .filter((sobre) => opciones.incluirArchivados === true || !sobre.archivado)
            .map(
              (sobre): SobreDetallado => ({
                ...aSobre(sobre),
                nombre: sobre.nombre,
                montoObjetivo: centavos(sobre.montoObjetivo),
                icono: sobre.icono,
                descripcion: sobre.descripcion,
                archivado: sobre.archivado,
              }),
            ),
        ),
      buscarAunqueArchivado: (usuarioId, sobreId) => {
        const sobre = soloDe(sobres, usuarioId).find((candidato) => candidato.id === sobreId);
        return Promise.resolve(sobre === undefined ? null : { ...aSobre(sobre), archivado: sobre.archivado });
      },
      editar: (usuarioId, sobreId, cambios) =>
        intentar(() => {
          const indice = indiceDe(sobres, usuarioId, sobreId);
          const sobre = sobres[indice];
          if (sobre === undefined) {
            throw new SobreNoEncontrado();
          }
          const archivado = cambios.archivado ?? sobre.archivado;
          const nombre = cambios.nombre ?? sobre.nombre;
          if (sobre.tipo === 'por_repartir' || sobre.tipo === 'pago_tarjeta') {
            if (archivado !== sobre.archivado || (sobre.tipo === 'por_repartir' && nombre !== sobre.nombre)) {
              throw new SobreDeSistema();
            }
          }
          if (!archivado) {
            exigirNombreLibre(sobresActivos(), usuarioId, nombre, sobre.id);
          }
          if (archivado && !sobre.archivado && saldoDelSobre(sobre.id) !== 0n) {
            throw new SobreConSaldo();
          }
          sobres[indice] = {
            ...sobre,
            nombre,
            archivado,
            montoObjetivo: cambios.montoObjetivo ?? sobre.montoObjetivo,
            icono: cambios.icono === undefined ? sobre.icono : cambios.icono,
            descripcion: cambios.descripcion === undefined ? sobre.descripcion : cambios.descripcion,
          };
        }),
      eliminar: (usuarioId, sobreId) =>
        intentar(() => {
          const indice = indiceDe(sobres, usuarioId, sobreId);
          const sobre = sobres[indice];
          if (sobre === undefined) {
            throw new SobreNoEncontrado();
          }
          if (sobreTieneMovimientos(sobre.id)) {
            throw new TieneMovimientos();
          }
          sobres.splice(indice, 1);
        }),
    },
    periodos: {
      buscar: (usuarioId, periodoId) => {
        const periodo = periodoDe(usuarioId, periodoId);
        return Promise.resolve(periodo === undefined ? null : aPeriodo(periodo));
      },
      buscarQueIncluye: (usuarioId, fecha) => {
        const periodo = soloDe(periodos, usuarioId).find((candidato) => candidato.inicia <= fecha && fecha <= candidato.termina);
        return Promise.resolve(periodo === undefined ? null : aPeriodo(periodo));
      },
      buscarPrimeroAbiertoDespues: (usuarioId, fecha) => {
        const periodo = soloDe(periodos, usuarioId)
          .filter((candidato) => !candidato.cerrado && candidato.inicia > fecha)
          .sort((a, b) => a.inicia.localeCompare(b.inicia))[0];
        return Promise.resolve(periodo === undefined ? null : aPeriodo(periodo));
      },
      crear: (nuevo) =>
        intentar(() => {
          const delUsuario = soloDe(periodos, nuevo.usuarioId).sort((a, b) => a.inicia.localeCompare(b.inicia));
          if (delUsuario.some((otro) => !otro.cerrado)) {
            throw new HayUnPeriodoAbierto();
          }
          const ultimo = delUsuario.at(-1);
          if (ultimo !== undefined && !sigueAlAnterior(nuevo.inicia, ultimo.termina)) {
            throw new PeriodoNoContiguo();
          }
          const periodo: PeriodoGuardado = {
            id: nuevoId('periodo'),
            ...nuevo,
            cerrado: false,
          };
          periodos.push(periodo);
          return aPeriodo(periodo);
        }),
      listar: (usuarioId) =>
        Promise.resolve(
          soloDe(periodos, usuarioId)
            .sort((a, b) => a.inicia.localeCompare(b.inicia))
            .map(
              (periodo): PeriodoConNombre => ({
                ...aPeriodo(periodo),
                nombre: periodo.nombre,
              }),
            ),
        ),
      editar: (usuarioId, periodoId, cambios) =>
        intentar(() => {
          const posicion = periodos.findIndex((periodo) => periodo.id === periodoId && periodo.usuarioId === usuarioId);
          const actual = periodos[posicion];
          if (actual === undefined) {
            throw new Error('El periodo no es del usuario');
          }
          if (actual.cerrado) {
            throw new PeriodoYaCerrado();
          }
          const editado: PeriodoGuardado = { ...actual, ...cambios };
          const otros = soloDe(periodos, usuarioId).filter((otro) => otro.id !== periodoId);
          if (otros.some((otro) => seSolapan(otro, editado))) {
            throw new PeriodosSeSolapan();
          }
          const anterior = otros
            .filter((otro) => otro.inicia < actual.inicia)
            .sort((a, b) => a.inicia.localeCompare(b.inicia))
            .at(-1);
          if (editado.inicia !== actual.inicia && anterior !== undefined && !sigueAlAnterior(editado.inicia, anterior.termina)) {
            throw new PeriodoNoContiguo();
          }
          periodos[posicion] = editado;
          return { ...aPeriodo(editado), nombre: editado.nombre };
        }),
      fechasDeMovimientos: (usuarioId, periodoId, desde) => {
        const fechas = [
          ...soloDe(guardadas, usuarioId)
            .filter((operacion) => operacion.periodoId === periodoId)
            .map((operacion) => operacion.fecha),
          ...soloDe(presupuesto, usuarioId)
            .filter((linea) => linea.periodoId === periodoId)
            .map((linea) => linea.fecha),
        ]
          .filter((fecha) => fecha >= desde)
          .sort();
        return Promise.resolve({ primera: fechas[0] ?? null, ultima: fechas.at(-1) ?? null });
      },
      cerrar: (cierre) =>
        intentar(() => {
          const periodo = periodoDe(cierre.usuarioId, cierre.periodoId);
          if (periodo === undefined) {
            throw new Error('El periodo no es del usuario');
          }
          if (periodo.cerrado) {
            throw new PeriodoYaCerrado();
          }
          if (soloDe(periodos, cierre.usuarioId).some((otro) => !otro.cerrado && otro.inicia < periodo.inicia)) {
            throw new HayUnPeriodoAnteriorAbierto();
          }
          const movimientos = cierre.calcularMovimientos(saldosHasta(cierre.usuarioId, cierre.periodoId));
          if (sumar(movimientos.map((movimiento) => movimiento.monto)) !== 0n) {
            throw new Error('Los movimientos del cierre no suman cero');
          }
          validarPresupuesto(cierre.usuarioId, cierre.periodoId, movimientos);
          if (soloDe(periodos, cierre.usuarioId).some((otro) => seSolapan(otro, cierre.siguiente))) {
            throw new PeriodosSeSolapan();
          }
          apuntar(cierre.usuarioId, cierre.periodoId, nuevoId('cierre'), periodo.termina, null, movimientos);
          periodo.cerrado = true;
          const siguiente: PeriodoGuardado = {
            id: nuevoId('periodo'),
            usuarioId: cierre.usuarioId,
            ...cierre.siguiente,
            cerrado: false,
          };
          periodos.push(siguiente);
          return {
            movimientos: movimientos.length,
            siguiente: aPeriodo(siguiente),
          };
        }),
    },
    operaciones: {
      buscarPorClave: (usuarioId, clave) => {
        const operacion = soloDe(guardadas, usuarioId).find((guardada) => guardada.claveIdempotencia === clave);
        if (operacion === undefined) {
          return Promise.resolve(null);
        }
        const periodo = periodoDe(usuarioId, operacion.periodoId);
        return Promise.resolve({
          transaccionId: operacion.transaccionId,
          clase: operacion.clase,
          periodoId: operacion.periodoId,
          capturaTardia: periodo !== undefined && operacion.fecha < periodo.inicia,
        });
      },
      guardar: (operacion) =>
        intentar(() => {
          const antes = {
            guardadas: guardadas.length,
            presupuesto: presupuesto.length,
          };
          try {
            const { corrige, ...sinCorreccion } = operacion;
            const previa = soloDe(guardadas, operacion.usuarioId).find(
              (guardada) => operacion.claveIdempotencia !== null && guardada.claveIdempotencia === operacion.claveIdempotencia,
            );
            if (previa !== undefined) {
              return previa.transaccionId;
            }
            if (corrige !== undefined) {
              guardarOperacion({
                ...sinCorreccion,
                descripcion: corrige.descripcion,
                notas: null,
                clase: 'reversa',
                claveIdempotencia: null,
                revierteId: corrige.transaccionId,
                movimientos: corrige.movimientos,
                movimientosPresupuesto: corrige.movimientosPresupuesto,
              });
            }
            return guardarOperacion(operacion);
          } catch (error) {
            guardadas.splice(antes.guardadas);
            presupuesto.splice(antes.presupuesto);
            throw error;
          }
        }),
      leer: (usuarioId, transaccionId) => {
        const operacion = soloDe(guardadas, usuarioId).find((guardada) => guardada.transaccionId === transaccionId);
        return Promise.resolve(
          operacion === undefined
            ? null
            : {
                periodoId: operacion.periodoId,
                descripcion: operacion.descripcion,
                notas: operacion.notas,
                clase: operacion.clase,
                revertida: guardadas.some((guardada) => guardada.revierteId === transaccionId),
                conDevoluciones: devolucionesDe(usuarioId, transaccionId).some(
                  (devolucion) => !guardadas.some((guardada) => guardada.revierteId === devolucion.transaccionId),
                ),
                movimientos: operacion.movimientos,
                movimientosPresupuesto: operacion.movimientosPresupuesto,
              },
        );
      },
      recientes: (usuarioId, limite) =>
        Promise.resolve(
          soloDe(guardadas, usuarioId)
            .map((operacion, orden) => ({ operacion, orden }))
            .filter(
              ({ operacion }) =>
                operacion.clase !== 'reversa' && !guardadas.some((guardada) => guardada.revierteId === operacion.transaccionId),
            )
            .sort((a, b) => b.operacion.fecha.localeCompare(a.operacion.fecha) || b.orden - a.orden)
            .slice(0, limite)
            .map(({ operacion }) => ({
              transaccionId: operacion.transaccionId,
              fecha: operacion.fecha,
              descripcion: operacion.descripcion,
              clase: operacion.clase,
              lineas: operacion.movimientos.flatMap((movimiento) => {
                const cuenta = cuentas.find((guardada) => guardada.id === movimiento.cuentaId);
                return cuenta === undefined
                  ? []
                  : [
                      {
                        cuentaId: cuenta.id,
                        nombre: cuenta.nombre,
                        tipo: cuenta.tipo,
                        esSistema: cuenta.esSistema,
                        color: cuenta.color,
                        icono: cuenta.icono,
                        monto: movimiento.monto,
                      },
                    ];
              }),
            })),
        ),
      loDevuelto: (usuarioId, transaccionId) => {
        const devoluciones = devolucionesDe(usuarioId, transaccionId);
        const conSusReversas = [
          ...devoluciones,
          ...soloDe(guardadas, usuarioId).filter((guardada) =>
            devoluciones.some((devolucion) => devolucion.transaccionId === guardada.revierteId),
          ),
        ];
        return Promise.resolve({
          movimientos: conSusReversas.flatMap((operacion) => operacion.movimientos),
          movimientosPresupuesto: conSusReversas.flatMap((operacion) => operacion.movimientosPresupuesto),
        });
      },
    },
    presupuesto: {
      guardarMovimientos: (nuevos) =>
        intentar(() => {
          const llave = nuevos.claveIdempotencia === null ? null : `${nuevos.usuarioId}|${nuevos.claveIdempotencia}`;
          const previo = llave === null ? undefined : gruposPorClave.get(llave);
          if (previo !== undefined) {
            return previo;
          }
          if (sumar(nuevos.movimientos.map((movimiento) => movimiento.monto)) !== 0n) {
            throw new Error('Los movimientos entre sobres no suman cero');
          }
          validarPresupuesto(nuevos.usuarioId, nuevos.periodoId, nuevos.movimientos);
          const grupoId = nuevoId('grupo');
          apuntar(nuevos.usuarioId, nuevos.periodoId, grupoId, nuevos.fecha, null, nuevos.movimientos);
          marcarCreacion(grupoId);
          if (llave !== null) {
            gruposPorClave.set(llave, grupoId);
          }
          return grupoId;
        }),
      netoDeAhorroPorPeriodo: (usuarioId) => {
        const netos = new Map<string, bigint>();
        for (const movimiento of soloDe(presupuesto, usuarioId)) {
          if (sobres.find((sobre) => sobre.id === movimiento.sobreId)?.tipo === 'ahorro') {
            netos.set(movimiento.periodoId, (netos.get(movimiento.periodoId) ?? 0n) + movimiento.monto);
          }
        }
        return Promise.resolve(netos);
      },
      revertirGrupo: (reversa) =>
        intentar(() => {
          const llave = reversa.claveIdempotencia === null ? null : `${reversa.usuarioId}|${reversa.claveIdempotencia}`;
          const previo = llave === null ? undefined : gruposPorClave.get(llave);
          if (previo !== undefined) {
            return previo;
          }
          const esReversa = [...reversasDeGrupo.values()].some((otra) => otra.reversaGrupoId === reversa.grupoId);
          if (reversasDeGrupo.has(reversa.grupoId) || esReversa) {
            throw new MovimientoEntreSobresYaDeshecho();
          }
          if (periodoDe(reversa.usuarioId, reversa.periodoId)?.cerrado !== false) {
            throw new PeriodoCerrado();
          }
          validarPresupuesto(reversa.usuarioId, reversa.periodoId, reversa.movimientos);
          const grupoId = nuevoId('grupo');
          apuntar(reversa.usuarioId, reversa.periodoId, grupoId, reversa.fecha, null, reversa.movimientos);
          marcarCreacion(grupoId);
          reversasDeGrupo.set(reversa.grupoId, { reversaGrupoId: grupoId, fecha: reversa.fecha, usuarioId: reversa.usuarioId });
          if (llave !== null) {
            gruposPorClave.set(llave, grupoId);
          }
          return grupoId;
        }),
      saldosHasta: (usuarioId, periodoId) => Promise.resolve(saldosHasta(usuarioId, periodoId)),
      saldoDeSobre: (usuarioId, sobreId) =>
        Promise.resolve(
          centavos(
            sumar(
              soloDe(presupuesto, usuarioId)
                .filter((movimiento) => movimiento.sobreId === sobreId)
                .map((movimiento) => movimiento.monto),
            ),
          ),
        ),
      movimientosHasta: (usuarioId, periodoId) => Promise.resolve(movimientosHasta(usuarioId, periodoId).map(aGuardado)),
      movimientosDeSobre: (usuarioId, sobreId) =>
        Promise.resolve(
          soloDe(presupuesto, usuarioId)
            .filter((movimiento) => movimiento.sobreId === sobreId)
            .map(aGuardado)
            .sort((a, b) => b.fecha.localeCompare(a.fecha)),
        ),
    },
  };

  return {
    repos,
    guardadas,
    presupuesto,
    periodoCerrado: (periodoId) => periodos.find((periodo) => periodo.id === periodoId)?.cerrado ?? false,
  };
}
