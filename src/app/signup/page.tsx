import type { Metadata } from 'next';
import AuthForm from '@/app/ui/auth-form';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create an account to manage your customers and invoices securely.',
};

export default function SignupPage() {
  return (
    <AuthForm
      mode="signup"
      connectionIds={{
        google: process.env.KINDE_GOOGLE_CONNECTION_ID ?? '',
        apple: process.env.KINDE_APPLE_CONNECTION_ID ?? '',
        email: process.env.KINDE_EMAIL_CONNECTION_ID ?? '',
      }}
    />
  );
}
