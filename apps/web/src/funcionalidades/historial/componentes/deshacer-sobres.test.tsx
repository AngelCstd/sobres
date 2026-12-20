import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Boton } from '@/compartido/ui/atomos/boton';
import { ProveedorDeSesion } from '@/compartido/sesion/contexto-de-sesion';
import { AvisoDeListo } from '@/funcionalidades/registro/componentes/aviso-de-listo';
import { type AccionesDelRegistro, ProveedorDelRegistro } from '@/funcionalidades/registro/hooks/acciones-del-registro';
import { ProveedorDelAvisoDeListo, useAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import { esquemaDeGrupoDeSobres } from '../esquemas/historial';
import { type AccionesDelHistorial, ProveedorDelHistorial } from '../hooks/acciones-del-historial';
import { detalleDeSobres } from '../servicios/detalle-del-movimiento';
import { GRUPO_EN_JSON } from '../servicios/historial-de-prueba';
import { DetalleDeSobresVista } from './detalle-del-movimiento';

const router = { back: vi.fn(), replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/funcionalidades/autenticacion/acciones/iniciar-sesion', () => ({ cerrarSesion: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
});

function pintarDetalle(json: Record<string, unknown>) {
  const deshacerSobres = vi.fn<NonNullable<AccionesDelHistorial['deshacerSobres']>>(() => Promise.resolve({ tipo: 'listo' as const }));
  const acciones: AccionesDelHistorial = { cargarMas: vi.fn(), corregir: vi.fn(), deshacerSobres };
  const registro: AccionesDelRegistro = { registrar: vi.fn(), deshacer: vi.fn(), crearCuenta: vi.fn(), nuevaClave: vi.fn(() => 'k1') };
  render(
    <ProveedorDeSesion sesion={{ usuarioId: 'u1', correo: 'angel@correo.com' }}>
      <ProveedorDelRegistro acciones={registro}>
        <ProveedorDelHistorial acciones={acciones}>
          <DetalleDeSobresVista detalle={detalleDeSobres(esquemaDeGrupoDeSobres.parse(json), 'p-dic')} />
        </ProveedorDelHistorial>
      </ProveedorDelRegistro>
    </ProveedorDeSesion>,
  );
  return { deshacerSobres, usuario: userEvent.setup() };
}

function Avisar() {
  const { avisar } = useAvisoDeListo();
  return (
    <Boton
      onClick={() => {
        avisar('Listo, moviste $300', null, 'g-1');
      }}
    >
      Mover
    </Boton>
  );
}

describe('Deshacer movimientos entre sobres', () => {
  it('el detalle de un movimiento entre sobres del periodo abierto deja deshacerlo después de confirmar', async () => {
    const { deshacerSobres, usuario } = pintarDetalle(GRUPO_EN_JSON);
    await usuario.click(screen.getByRole('button', { name: 'Deshacer movimiento' }));
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sí, deshacer' }));
    expect(deshacerSobres).toHaveBeenCalledWith('g-1');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('si ya se deshizo, enseña cuándo y ya no ofrece deshacer', () => {
    pintarDetalle({ ...GRUPO_EN_JSON, deshecha: true, deshechaEn: '2026-12-19' });
    expect(screen.getByRole('status').textContent).toContain('Lo deshiciste el 19 dic.');
    expect(screen.queryByRole('button', { name: 'Deshacer movimiento' })).toBeNull();
  });

  it('el aviso "Listo" de Mover, Agregar o Apartar trae Deshacer y deshace el grupo de sobres', async () => {
    const deshacerSobres = vi.fn(() => Promise.resolve({ tipo: 'listo' as const }));
    render(
      <ProveedorDelAvisoDeListo deshacer={vi.fn()} deshacerSobres={deshacerSobres}>
        <Avisar />
        <AvisoDeListo />
      </ProveedorDelAvisoDeListo>,
    );
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Mover' }));
    await usuario.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(deshacerSobres).toHaveBeenCalledWith('g-1');
    expect(await screen.findByText('Lo deshicimos. No quedó nada registrado.')).toBeDefined();
  });
});
