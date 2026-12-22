import { PencilIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { deleteInvoice } from '@/app/lib/actions';
import { invoiceListSearchParams } from '@/app/lib/utils';

export function CreateInvoice({
  query,
  currentPage,
  canWrite,
}: {
  query: string;
  currentPage: number;
  canWrite: boolean;
}) {
  if (!canWrite) return null;

  const search = invoiceListSearchParams(query, currentPage);

  return (
    <Link
      href={`/dashboard/invoices/create${search ? `?${search}` : ''}`}
      className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <span className="hidden md:block">Create Invoice</span>{' '}
      <PlusIcon className="h-5 md:ml-4" />
    </Link>
  );
}

export function UpdateInvoice({
  id,
  query,
  currentPage,
}: {
  id: string;
  query: string;
  currentPage: number;
}) {
  const search = invoiceListSearchParams(query, currentPage);

  return (
    <Link
      href={`/dashboard/invoices/${id}/edit${search ? `?${search}` : ''}`}
      className="rounded-md border p-2 hover:bg-gray-100"
    >
      <PencilIcon className="w-5" />
    </Link>
  );
}

export function DeleteInvoice({
  id,
  query,
  currentPage,
}: {
  id: string;
  query: string;
  currentPage: number;
}) {

  const deleteInvoiceWithState = deleteInvoice.bind(null, id, query, currentPage);

  return (
    <form action={deleteInvoiceWithState}>
      <button
        type="submit"
        className="rounded-md border p-2 hover:bg-gray-100"
      >
        <span className="sr-only">Delete invoice</span>
        <TrashIcon className="w-5" />
      </button>
    </form>
  );
}