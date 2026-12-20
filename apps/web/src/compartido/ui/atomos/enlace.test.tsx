import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Enlace } from './enlace';

const propsDelLink = vi.hoisted(() => ({ recibidas: [] as Record<string, unknown>[] }));

vi.mock('next/link', () => ({
  default: ({ children, href, prefetch }: { readonly children: ReactNode; readonly href: string; readonly prefetch?: unknown }) => {
    propsDelLink.recibidas.push({ href, prefetch });
    return <span data-href={href}>{children}</span>;
  },
}));

describe('Enlace', () => {
  it('no precarga la pantalla de destino: la API solo se llama al tocar el enlace, no al pasar o deslizar encima', () => {
    render(<Enlace href="/">Inicio</Enlace>);
    expect(screen.getByText('Inicio')).toBeDefined();
    expect(propsDelLink.recibidas.at(-1)).toEqual({ href: '/', prefetch: false });
  });
});
