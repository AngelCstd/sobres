export abstract class ErrorDominio extends Error {
  abstract readonly codigo: string;
}

export class MontoNoPositivo extends ErrorDominio {
  readonly codigo = 'MONTO_NO_POSITIVO';

  constructor() {
    super('El monto debe ser mayor a cero.');
  }
}

export class MismaCuenta extends ErrorDominio {
  readonly codigo = 'MISMA_CUENTA';

  constructor() {
    super('La cuenta de origen y la de destino deben ser distintas.');
  }
}

export class SaldoInicialVacio extends ErrorDominio {
  readonly codigo = 'SALDO_INICIAL_VACIO';

  constructor() {
    super('El saldo inicial necesita al menos una cuenta con saldo distinto de cero.');
  }
}

export class CuentaRepetida extends ErrorDominio {
  readonly codigo = 'CUENTA_REPETIDA';

  constructor() {
    super('Cada cuenta puede aparecer una sola vez en el saldo inicial.');
  }
}

export class ReversaVacia extends ErrorDominio {
  readonly codigo = 'REVERSA_VACIA';

  constructor() {
    super('No hay movimientos que revertir.');
  }
}

export class MismoSobre extends ErrorDominio {
  readonly codigo = 'MISMO_SOBRE';

  constructor() {
    super('El sobre de origen y el de destino deben ser distintos.');
  }
}

export class FaltaDecisionDeNegativo extends ErrorDominio {
  readonly codigo = 'FALTA_DECISION_DE_NEGATIVO';

  readonly sobreId: string;

  constructor(readonly sobresIds: readonly [string, ...string[]]) {
    super('Hay sobres en negativo sin decidir si se cubren con Por repartir o pasan al siguiente periodo.');
    this.sobreId = sobresIds[0];
  }
}

export class FechaInvalida extends ErrorDominio {
  readonly codigo = 'FECHA_INVALIDA';

  constructor(readonly fecha: string) {
    super('La fecha debe tener el formato AAAA-MM-DD y existir en el calendario.');
  }
}

export class RangoDePeriodoInvalido extends ErrorDominio {
  readonly codigo = 'RANGO_DE_PERIODO_INVALIDO';

  constructor() {
    super('El periodo debe terminar el mismo día que empieza o después.');
  }
}

export class CuentaNoEncontrada extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ENCONTRADA';

  constructor() {
    super('La cuenta no existe.');
  }
}

export class SobreNoEncontrado extends ErrorDominio {
  readonly codigo = 'SOBRE_NO_ENCONTRADO';

  constructor() {
    super('El sobre no existe.');
  }
}

export class CuentaNoPuedePagar extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_PUEDE_PAGAR';

  constructor() {
    super('Solo se puede pagar con efectivo, débito o tarjeta.');
  }
}

export class SobreNoAdmiteGastos extends ErrorDominio {
  readonly codigo = 'SOBRE_NO_ADMITE_GASTOS';

  constructor() {
    super('Solo se puede gastar de un sobre de gasto o de ahorro.');
  }
}

export class SinPeriodoParaLaFecha extends ErrorDominio {
  readonly codigo = 'SIN_PERIODO_PARA_LA_FECHA';

  constructor() {
    super('No hay un periodo que incluya esa fecha. Crea el periodo primero.');
  }
}

export class PeriodoCerrado extends ErrorDominio {
  readonly codigo = 'PERIODO_CERRADO';

  constructor() {
    super('El periodo de esa fecha ya está cerrado.');
  }
}

export class TarjetaSinSobreDePago extends ErrorDominio {
  readonly codigo = 'TARJETA_SIN_SOBRE_DE_PAGO';

  constructor() {
    super('La tarjeta no tiene su sobre Pago de tarjeta.');
  }
}

export class CuentaNoEsDeIngreso extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ES_DE_INGRESO';

  constructor() {
    super('La fuente debe ser una cuenta de ingreso, como tu sueldo.');
  }
}

export class CuentaNoEsEfectivo extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ES_EFECTIVO';

  constructor() {
    super('Esta operación solo acepta cuentas de efectivo o débito.');
  }
}

export class CuentaNoEsPersona extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ES_PERSONA';

  constructor() {
    super('La cuenta debe ser de una persona.');
  }
}

export class TransferenciaNoPermitida extends ErrorDominio {
  readonly codigo = 'TRANSFERENCIA_NO_PERMITIDA';

  constructor() {
    super('Solo se transfiere entre tus cuentas de efectivo, débito o tarjeta.');
  }
}

export class SobreNoPuedeDarDinero extends ErrorDominio {
  readonly codigo = 'SOBRE_NO_PUEDE_DAR_DINERO';

  constructor() {
    super('Solo se presta o se paga una deuda desde Por repartir o desde un sobre de gasto o de ahorro.');
  }
}

export class PeriodoNoEncontrado extends ErrorDominio {
  readonly codigo = 'PERIODO_NO_ENCONTRADO';

  constructor() {
    super('El periodo no existe.');
  }
}

export class PeriodoYaCerrado extends ErrorDominio {
  readonly codigo = 'PERIODO_YA_CERRADO';

  constructor() {
    super('Ese periodo ya estaba cerrado.');
  }
}

export class HayUnPeriodoAnteriorAbierto extends ErrorDominio {
  readonly codigo = 'HAY_UN_PERIODO_ANTERIOR_ABIERTO';

  constructor() {
    super('Primero cierra el periodo abierto más antiguo.');
  }
}

export class HayUnPeriodoAbierto extends ErrorDominio {
  readonly codigo = 'HAY_UN_PERIODO_ABIERTO';

  constructor() {
    super('Ya tienes un periodo abierto: ciérralo antes de abrir otro.');
  }
}

export class PeriodoNoContiguo extends ErrorDominio {
  readonly codigo = 'PERIODO_NO_CONTIGUO';

  constructor() {
    super('Un periodo nuevo debe empezar el día después de que termina el último.');
  }
}

export class NombreDePagoDeTarjetaOcupado extends ErrorDominio {
  readonly codigo = 'NOMBRE_DE_PAGO_DE_TARJETA_OCUPADO';

  constructor() {
    super('Ya tienes un sobre con el nombre del Pago de esta tarjeta: renómbralo o elige otro nombre para la tarjeta.');
  }
}

export class PeriodosSeSolapan extends ErrorDominio {
  readonly codigo = 'PERIODOS_SE_SOLAPAN';

  constructor() {
    super('Ese periodo se encima con otro que ya existe.');
  }
}

export class NombreRepetido extends ErrorDominio {
  readonly codigo = 'NOMBRE_REPETIDO';

  constructor() {
    super('Ya tienes algo con ese nombre. Usa otro.');
  }
}

export class CuentaNoAdmiteSaldoInicial extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ADMITE_SALDO_INICIAL';

  constructor() {
    super('El saldo inicial solo se pone en cuentas de efectivo, débito, tarjeta o de una persona.');
  }
}

export class TransaccionNoEncontrada extends ErrorDominio {
  readonly codigo = 'TRANSACCION_NO_ENCONTRADA';

  constructor() {
    super('El movimiento no existe.');
  }
}

export class NoSeRevierteUnaReversa extends ErrorDominio {
  readonly codigo = 'NO_SE_REVIERTE_UNA_REVERSA';

  constructor() {
    super('Una reversa no se revierte. Registra el movimiento de nuevo.');
  }
}

export class TransaccionYaRevertida extends ErrorDominio {
  readonly codigo = 'TRANSACCION_YA_REVERTIDA';

  constructor() {
    super('Ese movimiento ya se había revertido.');
  }
}

export class ClaveDeIdempotenciaReusada extends ErrorDominio {
  readonly codigo = 'CLAVE_DE_IDEMPOTENCIA_REUSADA';

  constructor() {
    super('Esa clave de idempotencia ya se usó para otro tipo de movimiento.');
  }
}

export class PagoDeTarjetaNoSeMueve extends ErrorDominio {
  readonly codigo = 'PAGO_DE_TARJETA_NO_SE_MUEVE';

  constructor() {
    super('El dinero del Pago de tarjeta es para pagar la tarjeta: no se mueve a otro sobre.');
  }
}

type ModuloDeErrores = typeof import('./errores.js');
type ErroresConcretos = Exclude<keyof ModuloDeErrores, 'ErrorDominio'>;

export type CodigoDeErrorDominio = {
  [Nombre in ErroresConcretos]: InstanceType<ModuloDeErrores[Nombre]>['codigo'];
}[ErroresConcretos];

export class CuentaNoEsCategoriaDeGasto extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ES_CATEGORIA_DE_GASTO';

  constructor() {
    super('La categoría debe ser una cuenta de gasto, como Chucherías o Súper.');
  }
}

export class PagoSinPartes extends ErrorDominio {
  readonly codigo = 'PAGO_SIN_PARTES';

  constructor() {
    super('Un pago necesita al menos una parte: un gasto o un préstamo.');
  }
}

export class PrestamoSinSobre extends ErrorDominio {
  readonly codigo = 'PRESTAMO_SIN_SOBRE';

  constructor() {
    super('Prestar con efectivo o débito necesita el sobre de donde sale el dinero. Con tarjeta de crédito no se elige sobre.');
  }
}

export class PartesNoSumanElTotal extends ErrorDominio {
  readonly codigo = 'PARTES_NO_SUMAN_EL_TOTAL';

  constructor() {
    super('Las partes del pago deben sumar exactamente el total.');
  }
}

export class DiaDeTarjetaInvalido extends ErrorDominio {
  readonly codigo = 'DIA_DE_TARJETA_INVALIDO';

  constructor() {
    super('El día de corte y el día límite de pago deben ser números del 1 al 31.');
  }
}

export class CuentaNoEsTarjeta extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ES_TARJETA';

  constructor() {
    super('El día de corte y el día límite solo se ponen en una tarjeta de crédito.');
  }
}

export class SoloSeDevuelveUnGasto extends ErrorDominio {
  readonly codigo = 'SOLO_SE_DEVUELVE_UN_GASTO';

  constructor() {
    super('Solo se registra una devolución de un gasto o de un pago dividido.');
  }
}

export class SobreNoEstaEnElGasto extends ErrorDominio {
  readonly codigo = 'SOBRE_NO_ESTA_EN_EL_GASTO';

  constructor() {
    super('La devolución regresa a un sobre del que salió ese gasto.');
  }
}

export class CategoriaNoEstaEnElGasto extends ErrorDominio {
  readonly codigo = 'CATEGORIA_NO_ESTA_EN_EL_GASTO';

  constructor() {
    super('La devolución sale de una categoría de ese gasto.');
  }
}

export class FaltaCategoriaDeLaDevolucion extends ErrorDominio {
  readonly codigo = 'FALTA_CATEGORIA_DE_LA_DEVOLUCION';

  constructor() {
    super('Ese gasto tiene varias categorías: elige de cuál es la devolución.');
  }
}

export class DevolucionExcedeLoGastado extends ErrorDominio {
  readonly codigo = 'DEVOLUCION_EXCEDE_LO_GASTADO';

  constructor() {
    super('La devolución es mayor que lo que falta por devolver de ese sobre o de esa categoría.');
  }
}

export class TransaccionConDevoluciones extends ErrorDominio {
  readonly codigo = 'TRANSACCION_CON_DEVOLUCIONES';

  constructor() {
    super('Ese gasto tiene devoluciones: revierte primero las devoluciones.');
  }
}

export class SinPeriodoAbierto extends ErrorDominio {
  readonly codigo = 'SIN_PERIODO_ABIERTO';

  constructor() {
    super('No tienes un periodo abierto. Crea uno para empezar.');
  }
}

export class CuentaConSaldo extends ErrorDominio {
  readonly codigo = 'CUENTA_CON_SALDO';

  constructor() {
    super('Esa cuenta todavía tiene saldo: déjala en cero antes de archivarla.');
  }
}

export class SobreConSaldo extends ErrorDominio {
  readonly codigo = 'SOBRE_CON_SALDO';

  constructor() {
    super('Ese sobre todavía tiene dinero: muévelo a otro sobre antes de archivarlo.');
  }
}

export class CuentaDeSistema extends ErrorDominio {
  readonly codigo = 'CUENTA_DE_SISTEMA';

  constructor() {
    super('Esa cuenta la maneja la app: no se renombra, no se archiva ni se elimina.');
  }
}

export class SobreDeSistema extends ErrorDominio {
  readonly codigo = 'SOBRE_DE_SISTEMA';

  constructor() {
    super('Por repartir y los Pagos de tarjeta los maneja la app: no se editan, no se archivan ni se eliminan.');
  }
}

export class TieneMovimientos extends ErrorDominio {
  readonly codigo = 'TIENE_MOVIMIENTOS';

  constructor() {
    super('Ya tiene movimientos, así que no se puede eliminar: archívalo para que deje de aparecer.');
  }
}

export class PeriodoVencido extends ErrorDominio {
  readonly codigo = 'PERIODO_VENCIDO';

  constructor() {
    super('Tu periodo ya terminó: ciérralo para capturar movimientos con fechas nuevas.');
  }
}

export class MovimientoEntreSobresNoEncontrado extends ErrorDominio {
  readonly codigo = 'MOVIMIENTO_ENTRE_SOBRES_NO_ENCONTRADO';

  constructor() {
    super('No encontramos ese movimiento entre sobres.');
  }
}

export class SinDiferencia extends ErrorDominio {
  readonly codigo = 'SIN_DIFERENCIA';

  constructor() {
    super('El saldo real es igual al que ya tienes: no hay nada que ajustar.');
  }
}

export class CuentaNoSeOculta extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_SE_OCULTA';

  constructor() {
    super('Solo se ocultan cuentas de efectivo, débito, inversión o tarjeta.');
  }
}

export class CuentaNoEsDeInversion extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_ES_DE_INVERSION';

  constructor() {
    super('Solo se actualiza así el saldo de una cuenta de inversión; para las demás usa el ajuste de saldo.');
  }
}

export class CuentaNoSeAjusta extends ErrorDominio {
  readonly codigo = 'CUENTA_NO_SE_AJUSTA';

  constructor() {
    super('Solo se ajusta el saldo de cuentas de efectivo, débito o tarjeta.');
  }
}

export class SoloSeCorrigeElPeriodoAbierto extends ErrorDominio {
  readonly codigo = 'SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO';

  constructor() {
    super('Ese movimiento es de un periodo cerrado: para corregirlo haz un ajuste de saldo.');
  }
}

export class CorreccionDeOtroTipo extends ErrorDominio {
  readonly codigo = 'CORRECCION_DE_OTRO_TIPO';

  constructor() {
    super(
      'La corrección debe ser del mismo tipo de movimiento; un gasto, un pago dividido y un préstamo sí pueden cambiar entre ellos.',
    );
  }
}

export class MovimientosFueraDelPeriodo extends ErrorDominio {
  readonly codigo = 'MOVIMIENTOS_FUERA_DEL_PERIODO';

  constructor() {
    super('Con esas fechas quedarían movimientos fuera del periodo: elige fechas que los incluyan.');
  }
}

export class MovimientoEntreSobresYaDeshecho extends ErrorDominio {
  readonly codigo = 'MOVIMIENTO_ENTRE_SOBRES_YA_DESHECHO';

  constructor() {
    super('Ese movimiento entre sobres ya se deshizo, o es la reversa de otro.');
  }
}
