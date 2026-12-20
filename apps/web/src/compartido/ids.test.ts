import { describe, expect, it } from 'vitest';
import { idAleatorio, idDesdeBytes } from './ids';

describe('idDesdeBytes', () => {
  it('arma un UUID versión 4 con guiones a partir de 16 bytes', () => {
    expect(idDesdeBytes(new Uint8Array(16).fill(0xff))).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('marca la versión y la variante aunque los bytes vengan en cero', () => {
    expect(idDesdeBytes(new Uint8Array(16))).toBe('00000000-0000-4000-8000-000000000000');
  });
});

describe('idAleatorio', () => {
  it('no depende de crypto.randomUUID, que el teléfono no tiene fuera de https', () => {
    expect(idAleatorio()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('dos ids seguidos no se repiten', () => {
    expect(idAleatorio()).not.toBe(idAleatorio());
  });
});
