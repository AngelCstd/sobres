import type { Metadata } from 'next';
import { IconoBilletera } from '@/compartido/ui/atomos/iconos';
import { Logo } from '@/compartido/ui/atomos/logo';
import { iniciarSesion } from '@/funcionalidades/autenticacion/acciones/iniciar-sesion';
import { FormularioDeLogin } from '@/funcionalidades/autenticacion/componentes/formulario-de-login';

export const metadata: Metadata = { title: 'Entrar · Presupuestos' };

export default function PaginaDeLogin() {
  return (
    <main className="flex min-h-dvh flex-col justify-between gap-12 px-6 pt-[72px] pb-10">
      <header className="flex flex-col gap-5">
        <Logo icono={<IconoBilletera tamano={26} />} />
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl leading-tight font-bold tracking-tight">Presupuestos</h1>
          <p className="leading-normal text-tenue">Entra para ver cuánto tienes y cuánto te falta por repartir.</p>
        </div>
      </header>
      <FormularioDeLogin accion={iniciarSesion} />
    </main>
  );
}
