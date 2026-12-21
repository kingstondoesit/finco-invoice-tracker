import type { Metadata } from 'next';
import AuthForm from '@/app/ui/auth-form';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create an account to manage your customers and invoices securely.',
};

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
