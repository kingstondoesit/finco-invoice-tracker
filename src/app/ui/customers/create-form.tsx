'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/app/ui/button';
import { createCustomer, type CreateCustomerState } from '@/app/lib/actions';

const initialState: CreateCustomerState = {};

export default function CreateCustomerForm() {
  const [state, formAction, isPending] = useActionState(createCustomer, initialState);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  return (
    <form action={formAction} aria-busy={isPending} className="max-w-2xl">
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

        <fieldset aria-describedby={state.errors?.image_file ? 'customer-image-error' : 'customer-image-help'}>
          <legend className="mb-2 block text-sm font-medium text-gray-900">
            Profile photo
          </legend>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt="Selected customer photo preview"
                width={112}
                height={112}
                unoptimized
                className="h-28 w-28 shrink-0 rounded-full object-cover ring-4 ring-white shadow-sm"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border border-dashed border-gray-300 bg-white text-sm text-gray-400"
              >
                No photo
              </div>
            )}
            <div className="min-w-0 flex-1">
              <label htmlFor="image_file" className="sr-only">
                Upload a customer profile photo
              </label>
              <input
                id="image_file"
                name="image_file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                aria-invalid={Boolean(state.errors?.image_file)}
                aria-describedby={state.errors?.image_file ? 'customer-image-error' : 'customer-image-help'}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  setPreviewUrl(file ? URL.createObjectURL(file) : null);
                }}
                className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700 hover:file:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              />
              <p id="customer-image-help" className="mt-2 text-sm text-gray-500">
                JPG, PNG, or WebP. Maximum file size: 3 MB.
              </p>
              {state.errors?.image_file?.[0] && (
                <p id="customer-image-error" className="mt-2 text-sm text-red-600" role="alert">
                  {state.errors.image_file[0]}
                </p>
              )}
            </div>
          </div>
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
