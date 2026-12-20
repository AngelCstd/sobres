import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProveedorDeSesion, SinProveedorDeSesion, useSesion } from './contexto-de-sesion';

function MuestraLaSesion() {
  const { usuarioId, correo } = useSesion();
  return <p>{`${usuarioId} ${correo}`}</p>;
}

describe('useSesion', () => {
  it('entrega el usuario y el correo del proveedor sin pasarlos por props', () => {
    render(
      <ProveedorDeSesion sesion={{ usuarioId: 'u-1', correo: 'angel@ejemplo.com' }}>
        <div>
          <MuestraLaSesion />
        </div>
      </ProveedorDeSesion>,
    );
    expect(screen.getByText('u-1 angel@ejemplo.com').tagName).toBe('P');
  });

  it('falla con un error claro si se usa fuera del proveedor', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<MuestraLaSesion />)).toThrow(SinProveedorDeSesion);
  });
});
