import Link from 'next/link';
import { SignUpForm } from '@/components/SignUpForm';

export const metadata = { title: 'Crear cuenta' };

export default function RegistroPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 py-12">
      <h1 className="text-3xl font-bold">Crear cuenta</h1>
      <p className="text-ink-muted">
        Tu identidad nos sirve para evitar spam. Tus reportes pueden marcarse como anónimos.
      </p>
      <SignUpForm />
      <p className="text-center text-sm text-ink-muted">
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="text-primary hover:underline">
          Ingresa
        </Link>
      </p>
    </div>
  );
}
