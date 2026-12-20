import { describe, expect, it } from 'vitest';
import { avanzarEnvio, envioNuevo, type EstadoDelEnvio } from './envio-del-registro';

describe('avanzarEnvio', () => {
  it('guardar y salir bien deja el id de la transacción para poder deshacer', () => {
    let estado: EstadoDelEnvio = envioNuevo('k1');
    estado = avanzarEnvio(estado, { tipo: 'enviar' });
    expect(estado).toEqual({ fase: 'guardando', clave: 'k1' });
    estado = avanzarEnvio(estado, { tipo: 'recibir', resultado: { tipo: 'listo', transaccionId: 't1' } });
    expect(estado).toEqual({ fase: 'listo', transaccionId: 't1' });
  });

  it('un error regresa a editar con el mensaje y la misma clave, para no duplicar al reintentar', () => {
    const estado = avanzarEnvio(avanzarEnvio(envioNuevo('k1'), { tipo: 'enviar' }), { tipo: 'recibir', resultado: { tipo: 'error', mensaje: 'Falló' } });
    expect(estado).toEqual({ fase: 'editando', clave: 'k1', error: 'Falló' });
    expect(avanzarEnvio(estado, { tipo: 'cerrarError' })).toEqual(envioNuevo('k1'));
  });

  it('periodo terminado cambia a su propia fase', () => {
    const estado = avanzarEnvio(avanzarEnvio(envioNuevo('k1'), { tipo: 'enviar' }), { tipo: 'recibir', resultado: { tipo: 'periodo_terminado' } });
    expect(estado).toEqual({ fase: 'periodo_terminado' });
  });

  it('no envía dos veces mientras guarda', () => {
    const guardando = avanzarEnvio(envioNuevo('k1'), { tipo: 'enviar' });
    expect(avanzarEnvio(guardando, { tipo: 'enviar' })).toBe(guardando);
  });
});
