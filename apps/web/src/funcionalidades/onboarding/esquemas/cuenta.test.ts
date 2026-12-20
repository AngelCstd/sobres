import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDeCuenta } from './cuenta';

describe('esquemaDeCuenta', () => {
  it('una cuenta de efectivo guarda su saldo en centavos', () => {
    expect(leerFormulario(esquemaDeCuenta, { tipo: 'efectivo', nombre: ' BBVA débito ', saldo: '12,500.50' })).toEqual({
      ok: true,
      datos: { tipo: 'efectivo', nombre: 'BBVA débito', saldo: centavos(1_250_050n) },
    });
  });

  it('un saldo vacío cuenta como cero', () => {
    const lectura = leerFormulario(esquemaDeCuenta, { tipo: 'efectivo', nombre: 'Cartera', saldo: '' });

    expect(lectura.ok && lectura.datos).toMatchObject({ saldo: centavos(0n) });
  });

  it('rechaza montos con letras o negativos con un ejemplo de cómo escribirlos', () => {
    expect(leerFormulario(esquemaDeCuenta, { tipo: 'efectivo', nombre: 'Cartera', saldo: '-50' })).toEqual({
      ok: false,
      errores: { saldo: 'Escribe una cantidad como 1,250.50' },
    });
  });

  it('una tarjeta exige días de corte y límite entre 1 y 31', () => {
    expect(leerFormulario(esquemaDeCuenta, { tipo: 'tarjeta', nombre: 'Azul', diaDeCorte: '0', diaLimite: '32', deuda: '' })).toEqual({
      ok: false,
      errores: { diaDeCorte: 'Escribe un día del 1 al 31.', diaLimite: 'Escribe un día del 1 al 31.' },
    });
  });

  it('una persona que te debe queda en positivo y una a quien le debes queda en negativo', () => {
    const meDebe = leerFormulario(esquemaDeCuenta, { tipo: 'persona', nombre: 'Ian', relacion: 'meDebe', monto: '500' });
    const leDebo = leerFormulario(esquemaDeCuenta, { tipo: 'persona', nombre: 'Sofi', relacion: 'leDebo', monto: '500' });

    expect(meDebe.ok && meDebe.datos).toMatchObject({ meDebe: centavos(50_000n) });
    expect(leDebo.ok && leDebo.datos).toMatchObject({ meDebe: centavos(-50_000n) });
  });

  it('si están a mano no importa el monto escrito', () => {
    const lectura = leerFormulario(esquemaDeCuenta, { tipo: 'persona', nombre: 'Ian', relacion: 'aMano', monto: '300' });

    expect(lectura.ok && lectura.datos).toMatchObject({ meDebe: centavos(0n) });
  });

  it('una persona a mano se guarda aunque el formulario no mande el campo de cuánto', () => {
    const lectura = leerFormulario(esquemaDeCuenta, { tipo: 'persona', nombre: 'Sofi', relacion: 'aMano' });

    expect(lectura.ok && lectura.datos).toMatchObject({ meDebe: centavos(0n) });
  });

  it('una fuente de ingreso solo necesita nombre', () => {
    expect(leerFormulario(esquemaDeCuenta, { tipo: 'ingreso', nombre: 'Sueldo' })).toEqual({ ok: true, datos: { tipo: 'ingreso', nombre: 'Sueldo' } });
  });

  it('pide un nombre', () => {
    expect(leerFormulario(esquemaDeCuenta, { tipo: 'ingreso', nombre: '   ' })).toEqual({ ok: false, errores: { nombre: 'Ponle un nombre.' } });
  });
});
