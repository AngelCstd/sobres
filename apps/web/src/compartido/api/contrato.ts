export type RespuestaDeApi =
  | { readonly ok: true; readonly datos: unknown }
  | { readonly ok: false; readonly codigo: string | null; readonly mensaje: string | null };

export type PedidoALaApi = {
  readonly metodo: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly ruta: string;
  readonly cuerpo?: unknown;
  readonly clave?: string;
};

export type EnviarALaApi = (pedido: PedidoALaApi) => Promise<RespuestaDeApi>;
