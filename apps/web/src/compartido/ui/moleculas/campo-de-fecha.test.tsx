import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CampoDeFecha } from './campo-de-fecha';

describe('CampoDeFecha', () => {
  it('muestra la fecha en español y la cambia al elegir otra en el selector del teléfono', () => {
    render(<CampoDeFecha etiqueta="Fecha" name="fecha" defaultValue="2026-12-18" />);
    expect(screen.getByText('18 dic 2026')).toBeDefined();
    const campo = screen.getByLabelText<HTMLInputElement>('Fecha');
    expect(campo.type).toBe('date');
    expect(campo.name).toBe('fecha');
    fireEvent.change(campo, { target: { value: '2026-01-05' } });
    expect(screen.getByText('5 ene 2026')).toBeDefined();
    expect(campo.value).toBe('2026-01-05');
  });

  it('el input nativo queda encima de la caja, transparente y del ancho de la caja', () => {
    render(<CampoDeFecha etiqueta="Fecha" name="fecha" defaultValue="2026-12-18" />);
    const campo = screen.getByLabelText('Fecha');
    expect(campo.className).toContain('absolute');
    expect(campo.className).toContain('opacity-0');
    expect(campo.className).toContain('min-w-0');
  });
});
