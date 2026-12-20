import { describe, expect, it } from 'vitest';
import { inicialDe, pestanaActiva, RUTAS, tituloDeLaRuta } from './rutas';

describe('pestanaActiva', () => {
  it('marca Inicio en la raíz y en el detalle del periodo', () => {
    expect(pestanaActiva('/')).toBe('inicio');
    expect(pestanaActiva('/periodo/cerrar')).toBe('inicio');
  });

  it('marca la pestaña de la sección aunque estés en una pantalla de detalle', () => {
    expect(pestanaActiva('/sobres')).toBe('sobres');
    expect(pestanaActiva(RUTAS.sobre('abc'))).toBe('sobres');
    expect(pestanaActiva('/cuentas/xyz')).toBe('cuentas');
    expect(pestanaActiva('/historial')).toBe('historial');
  });

  it('no marca ninguna pestaña en rutas fuera del menú, como el perfil', () => {
    expect(pestanaActiva('/perfil/categorias')).toBeNull();
    expect(pestanaActiva('/sobresalir')).toBeNull();
  });
});

describe('inicialDe', () => {
  it('usa la primera letra del correo en mayúscula, o un punto si no hay correo', () => {
    expect(inicialDe('angel@correo.com')).toBe('A');
    expect(inicialDe('  ')).toBe('·');
  });
});

describe('tituloDeLaRuta', () => {
  it('usa el último segmento conocido para titular la pantalla pendiente', () => {
    expect(tituloDeLaRuta(['sobres'])).toBe('Sobres');
    expect(tituloDeLaRuta(['sobres', 'abc-123'])).toBe('Sobres');
    expect(tituloDeLaRuta(['perfil', 'categorias'])).toBe('Categorías');
    expect(tituloDeLaRuta(['periodo', 'cerrar'])).toBe('Cerrar periodo');
  });

  it('dice Próximamente si ningún segmento es conocido', () => {
    expect(tituloDeLaRuta(['algo-raro'])).toBe('Próximamente');
  });
});
