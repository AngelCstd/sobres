import { FECHAS_DEL_ESCENARIO, probarContratoDeRepositorios } from '../contrato/contrato.js';
import { crearRepositoriosEnMemoria } from './index.js';

probarContratoDeRepositorios('en memoria', () => {
  const yo = 'usuario-yo';
  const otro = 'usuario-otro';
  const { repos } = crearRepositoriosEnMemoria({
    cuentas: [
      { id: 'debito', tipo: 'efectivo', usuarioId: yo },
      { id: 'tarjeta', tipo: 'tarjeta', usuarioId: yo },
      { id: 'gastos', tipo: 'gasto', usuarioId: yo },
      { id: 'debito-ajeno', tipo: 'efectivo', usuarioId: otro },
    ],
    sobres: [
      { id: 'comida', tipo: 'gasto', cuentaTarjetaId: null, usuarioId: yo },
      { id: 'pr', tipo: 'por_repartir', cuentaTarjetaId: null, usuarioId: yo },
      { id: 'pago-tarjeta', tipo: 'pago_tarjeta', cuentaTarjetaId: 'tarjeta', usuarioId: yo },
      { id: 'comida-ajena', tipo: 'gasto', cuentaTarjetaId: null, usuarioId: otro },
    ],
    periodos: [
      { id: 'mayo', ...FECHAS_DEL_ESCENARIO.periodoCerrado, cerrado: true, usuarioId: yo },
      { id: 'junio', ...FECHAS_DEL_ESCENARIO.periodoAbierto, cerrado: false, usuarioId: yo },
      { id: 'junio-ajeno', ...FECHAS_DEL_ESCENARIO.periodoAbierto, cerrado: false, usuarioId: otro },
    ],
  });
  return Promise.resolve({
    repos,
    usuarioId: yo,
    otroUsuarioId: otro,
    usuarioSinPreparar: 'usuario-nuevo',
    ids: {
      debito: 'debito',
      tarjeta: 'tarjeta',
      gastos: 'gastos',
      comida: 'comida',
      porRepartir: 'pr',
      pagoTarjeta: 'pago-tarjeta',
      periodoAbierto: 'junio',
      periodoCerrado: 'mayo',
      periodoAjeno: 'junio-ajeno',
      debitoAjeno: 'debito-ajeno',
      comidaAjena: 'comida-ajena',
    },
    cerrar: () => Promise.resolve(),
  });
});
