import { describe, expect, it } from 'vitest';
import { actualizacionDeInversion, pedidoDeInversion, rutaRapida } from '@/funcionalidades/hojas-rapidas/servicios/hojas-rapidas';
import { esquemaDelResumen } from '@/funcionalidades/inicio/esquemas/resumen';
import { resumenEnJson } from '@/funcionalidades/inicio/servicios/resumen-de-prueba';
import { pantallaDelInicio } from '@/funcionalidades/inicio/servicios/pantalla-del-inicio';
import { centavos } from '@presupuestos/dominio/dinero';
import { esquemaDeCuentaNueva } from '../esquemas/cuenta-nueva';
import { esquemaDeCuentas } from '../esquemas/cuentas';
import { pantallaDeCuentas } from './pantalla-de-cuentas';

const base = { diaDeCorte: null, diaLimite: null, icono: null };

describe('cuentas de inversión y ocultas', () => {
  it('una cuenta con esInversion se lee como Inversión y sale en su propio grupo', () => {
    const cuentas = esquemaDeCuentas.parse([
      { ...base, id: 'c-bbva', tipo: 'efectivo', nombre: 'BBVA', saldo: '500000' },
      { ...base, id: 'c-gbm', tipo: 'efectivo', nombre: 'GBM', saldo: '1000000', esInversion: true },
    ]);
    expect(cuentas.map((cuenta) => cuenta.tipo)).toEqual(['efectivo', 'inversion']);
    const pantalla = pantallaDeCuentas(cuentas);
    expect(pantalla.grupos.find((grupo) => grupo.tipo === 'inversion')?.filas).toMatchObject([{ nombre: 'GBM', icono: '📈', detalle: 'Inversión', monto: '$10,000' }]);
    expect(pantallaDeCuentas(cuentas.slice(0, 1)).grupos.some((grupo) => grupo.tipo === 'inversion')).toBe(false);
  });

  it('una cuenta oculta no suma en "Tienes hoy" y dice que está oculta en inicio', () => {
    const cuentas = esquemaDeCuentas.parse([
      { ...base, id: 'c-bbva', tipo: 'efectivo', nombre: 'BBVA', saldo: '500000' },
      { ...base, id: 'c-gbm', tipo: 'efectivo', nombre: 'GBM', saldo: '1000000', esInversion: true, oculta: true },
    ]);
    const pantalla = pantallaDeCuentas(cuentas);
    expect(pantalla.tienesHoy).toBe('$5,000.00');
    expect(pantalla.grupos.find((grupo) => grupo.tipo === 'inversion')?.filas[0]?.detalle).toBe('Inversión · Oculta en inicio');
  });

  it('crear una inversión manda tipo inversion, y "oculta" solo cuando la marcas', () => {
    expect(esquemaDeCuentaNueva.parse({ tipo: 'inversion', nombre: 'GBM', icono: '📈', oculta: 'si', saldo: '10,000' })).toEqual({
      tipo: 'inversion',
      nombre: 'GBM',
      icono: '📈',
      oculta: true,
      diaDeCorte: null,
      diaLimite: null,
      saldoInicial: '1000000',
    });
    expect(esquemaDeCuentaNueva.parse({ tipo: 'efectivo', nombre: 'BBVA', saldo: '' })).not.toHaveProperty('oculta');
  });

  it('actualizar saldo calcula si ganaste, perdiste o ya está al día', () => {
    expect(actualizacionDeInversion('GBM', centavos(1000000n), centavos(1053000n))).toMatchObject({ diferencia: 53000n, gano: true, texto: expect.stringContaining('"Rendimientos GBM"') as string });
    expect(actualizacionDeInversion('GBM', centavos(1000000n), centavos(980000n))).toMatchObject({ diferencia: -20000n, gano: false, texto: expect.stringContaining('"Pérdida de inversión"') as string });
    expect(actualizacionDeInversion('GBM', centavos(1000000n), centavos(1000000n))?.diferencia).toBe(0n);
    expect(actualizacionDeInversion('GBM', centavos(1000000n), null)).toBeNull();
  });

  it('el pedido va a /cuentas/:id/saldo-de-inversion con el saldo real y el sobre, sin campos de más', () => {
    const pedido = pedidoDeInversion({ cuentaId: 'c-gbm', saldoReal: centavos(1053000n), sobreId: 's-ahorro' });
    expect(rutaRapida(pedido)).toBe('/cuentas/c-gbm/saldo-de-inversion');
    expect(pedido.cuerpo).toEqual({ saldoRealCentavos: '1053000', sobreId: 's-ahorro', notas: null });
    expect(rutaRapida({ tipo: 'inversion' })).toBeNull();
  });

  it('en el inicio, el dinero de cuentas ocultas sale aparte y discreto', () => {
    const conOcultas = pantallaDelInicio(esquemaDelResumen.parse(resumenEnJson({ dinero: { efectivoYDebito: '1330000', deudaDeTarjetas: '420000', tienes: '910000', enCuentasOcultas: '1053000' } })));
    expect(conOcultas.enCuentasOcultas).toBe('+ $10,530 en cuentas ocultas');
    expect(pantallaDelInicio(esquemaDelResumen.parse(resumenEnJson())).enCuentasOcultas).toBeNull();
  });
});
