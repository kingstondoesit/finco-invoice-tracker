'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useActionState } from 'react';
import { Button } from '@/app/ui/button';
import { createCustomer, type CreateCustomerState } from '@/app/lib/actions';

const avatars = [
  { src: '/customers/amy-burns.png', name: 'Amy Burns' },
  { src: '/customers/balazs-orban.png', name: 'Balazs Orban' },
  { src: '/customers/delba-de-oliveira.png', name: 'Delba de Oliveira' },
  { src: '/customers/evil-rabbit.png', name: 'Evil Rabbit' },
  { src: '/customers/jordan-brew.png', name: 'Jordan Brew' },
  { src: '/customers/lee-robinson.png', name: 'Lee Robinson' },
  { src: '/customers/michael-novotny.png', name: 'Michael Novotny' },
];

const initialState: CreateCustomerState = {};

export default function CreateCustomerForm() {
  const [state, formAction, isPending] = useActionState(createCustomer, initialState);

  return (
    <form action={formAction} className="max-w-2xl">
      <div className="rounded-xl bg-gray-50 p-4 md:p-6">
        <div className="mb-5">
          <label htmlFor="name" className="mb-2 block text-sm font-medium text-gray-900">
            Customer name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={255}
            required
            aria-invalid={Boolean(state.errors?.name)}
            aria-describedby={state.errors?.name ? 'customer-name-error' : undefined}
            className="block w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm outline-2 placeholder:text-gray-500 focus:outline-blue-600"
            placeholder="Enter a customer name"
          />
          {state.errors?.name?.[0] && (
            <p id="customer-name-error" className="mt-2 text-sm text-red-600" role="alert">
              {state.errors.name[0]}
            </p>
          )}
        </div>

        <div className="mb-6">
          <label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-900">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={255}
            required
            aria-invalid={Boolean(state.errors?.email)}
            aria-describedby={state.errors?.email ? 'customer-email-error' : undefined}
            className="block w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm outline-2 placeholder:text-gray-500 focus:outline-blue-600"
            placeholder="name@company.com"
          />
          {state.errors?.email?.[0] && (
            <p id="customer-email-error" className="mt-2 text-sm text-red-600" role="alert">
              {state.errors.email[0]}
            </p>
          )}
        </div>

        <fieldset aria-describedby={state.errors?.image_url ? 'customer-image-error' : undefined}>
          <legend className="mb-2 block text-sm font-medium text-gray-900">
            Profile image
          </legend>
          <p className="mb-3 text-sm text-gray-500">
            Choose one of the profile images already available in your customer directory.
          </p>
          <div className="flex flex-wrap gap-3">
            {avatars.map((avatar, index) => {
              const id = `customer-avatar-${index}`;
              return (
                <div key={avatar.src}>
                  <input
                    id={id}
                    name="image_url"
                    type="radio"
                    value={avatar.src}
                    required
                    defaultChecked={index === 0}
                    className="peer sr-only"
                    aria-label={`${avatar.name} profile image`}
                    aria-describedby={state.errors?.image_url ? 'customer-image-error' : undefined}
                  />
                  <label
                    htmlFor={id}
                    className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-gray-200 bg-white p-2 text-center text-xs font-medium text-gray-700 transition hover:border-blue-300 peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600"
                  >
                    <Image
                      src={avatar.src}
                      alt=""
                      width={56}
                      height={56}
                      className="h-14 w-14 rounded-full object-cover"
                    />
                    <span>{avatar.name}</span>
                  </label>
                </div>
              );
            })}
          </div>
          {state.errors?.image_url?.[0] && (
            <p id="customer-image-error" className="mt-2 text-sm text-red-600" role="alert">
              {state.errors.image_url[0]}
            </p>
          )}
        </fieldset>
      </div>

      {state.message && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {state.message}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-4">
        <Link
          href="/dashboard/customers"
          className="flex h-10 items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Cancel
        </Link>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Creating customer…' : 'Create customer'}
        </Button>
      </div>
    </form>
  );
}
