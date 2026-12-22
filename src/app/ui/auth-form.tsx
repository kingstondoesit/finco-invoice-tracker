'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ChartBarSquareIcon } from '@heroicons/react/24/outline';
import { LoginLink, RegisterLink } from '@kinde-oss/kinde-auth-nextjs/components';

type AuthFormProps = {
  mode: 'login' | 'signup';
  connectionIds: {
    google: string;
    apple: string;
    email: string;
  };
};

export default function AuthForm({ mode, connectionIds }: AuthFormProps) {
  const [email, setEmail] = useState('');
  const emailInput = useRef<HTMLInputElement>(null);
  const isSignup = mode === 'signup';
  const EmailAuthLink = isSignup ? RegisterLink : LoginLink;
  const providers = [
    { name: 'Google', connectionId: connectionIds.google.trim() },
    { name: 'Apple', connectionId: connectionIds.apple.trim() },
  ].filter((provider) => provider.connectionId.length > 0);
  const emailConnectionId = connectionIds.email.trim();
  const emailAuthParams = {
    connection_id: emailConnectionId,
    login_hint: email.trim(),
  };

  const requireEmail = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!emailInput.current?.reportValidity()) {
      event.preventDefault();
      emailInput.current?.focus();
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 sm:px-6 lg:px-8">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-surface shadow-xl md:grid-cols-2">
        <div className="flex flex-col justify-between bg-brand p-8 text-white sm:p-10 lg:p-12">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <ChartBarSquareIcon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="text-xl font-semibold tracking-tight">Acme Finance</span>
            </div>
            <div className="mt-16 max-w-sm">
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-white/75">Invoice workspace</p>
              <h1 className="mt-4 text-balance text-3xl font-semibold leading-tight sm:text-4xl">
                {isSignup ? 'Make room for better business.' : 'Good to have you back.'}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-white/80">
                Keep customers, invoices, and your business finances moving in one clear place.
              </p>
            </div>
          </div>
          <div className="mt-16 border-t border-white/20 pt-5 text-sm text-white/75">
            Secure access to your finance workspace
          </div>
        </div>

        <div className="p-6 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-md">
            <p className="text-sm font-medium text-brand">ACME FINANCE</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              {isSignup ? 'Create your account' : 'Sign in to your account'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {isSignup ? 'Start organizing your invoices and customers.' : 'Choose a sign-in option to continue.'}
            </p>

            {providers.length > 0 && (
              <div className={`mt-6 grid gap-3 ${providers.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {providers.map((provider) => {
                  const ProviderAuthLink = isSignup ? RegisterLink : LoginLink;
                  return (
                    <ProviderAuthLink
                      key={provider.name}
                      authUrlParams={{ connection_id: provider.connectionId }}
                      className="flex min-h-12 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-foreground transition hover:border-brand hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                    >
                      Continue with {provider.name}
                    </ProviderAuthLink>
                  );
                })}
              </div>
            )}

            {emailConnectionId ? (
              <>
                {providers.length > 0 && (
                  <div className="my-5 flex items-center gap-4" aria-hidden="true">
                    <span className="h-px flex-1 bg-border" />
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted">Or with email</span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                )}

                <label htmlFor="email" className="mb-2 block text-sm font-medium text-foreground">
                  Email address
                </label>
                <input
                  ref={emailInput}
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  className="h-12 w-full rounded-lg border border-border bg-surface px-4 text-base text-foreground outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <EmailAuthLink
                  authUrlParams={emailAuthParams}
                  onClick={requireEmail}
                  className="mt-4 flex min-h-12 w-full items-center justify-center rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  {isSignup ? 'Sign up with email' : 'Continue with email'}
                </EmailAuthLink>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  You’ll enter your password or verification code securely on Kinde.
                </p>

                {!isSignup && (
                  <div className="mt-5 text-sm">
                    <LoginLink
                      authUrlParams={emailAuthParams}
                      onClick={requireEmail}
                      className="font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      Forgot password?
                    </LoginLink>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-6 text-sm text-muted">
                Email sign-in is not configured. Please use a configured social provider.
              </p>
            )}

            <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted">
              {isSignup ? 'Already have an account?' : 'New to Acme Finance?'}{' '}
              <Link
                href={isSignup ? '/login' : '/signup'}
                className="font-semibold text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {isSignup ? 'Sign in' : 'Create an account'}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
