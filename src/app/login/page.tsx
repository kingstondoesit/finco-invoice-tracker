import type { Metadata } from 'next';
import AuthForm from '@/app/ui/auth-form';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in securely to manage your customers and invoices.',
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
