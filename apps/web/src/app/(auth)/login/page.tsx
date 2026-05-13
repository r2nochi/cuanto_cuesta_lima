import Link from 'next/link';
import { LoginForm } from '@/components/LoginForm';

export const metadata = { title: 'Ingresar' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 py-12">
      <h1 className="text-3xl font-bold">Ingresar</h1>
      <p className="text-ink-muted">Usa tu email y contraseña.</p>
      <LoginForm next={next ?? '/canasta'} />
      <p className="text-center text-sm text-ink-muted">
        ¿Aún no tienes cuenta?{' '}
        <Link href="/registro" className="text-primary hover:underline">
          Regístrate
        </Link>
      </p>
    </div>
  );
}
