import type { Metadata } from 'next';
import AuthForm from '@/app/ui/auth-form';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in securely to manage your customers and invoices.',
};

export default function LoginPage() {
  return (
    <AuthForm
      mode="login"
      connectionIds={{
        google: process.env.KINDE_GOOGLE_CONNECTION_ID ?? '',
        apple: process.env.KINDE_APPLE_CONNECTION_ID ?? '',
        email: process.env.KINDE_EMAIL_CONNECTION_ID ?? '',
      }}
    />
  );
}
