import Form from '@/app/ui/invoices/edit-form';
import Breadcrumbs from '@/app/ui/invoices/breadcrumbs';
import { fetchInvoiceById, fetchCustomers } from '@/app/lib/data';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { invoiceListHref, invoiceListSearchParams } from '@/app/lib/utils';
import { getDatabaseAccess } from '@/app/lib/authorization';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Edit Invoice',
};

export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ query?: string; page?: string }>;
}) {
  if ((await getDatabaseAccess()) !== 'admin') {
    redirect('/dashboard/invoices?access=admin-required');
  }

  const params = await props.params;
  const id = params.id;
  const searchParams = await props.searchParams;
  const query = searchParams?.query ?? '';
  const currentPage = Number(searchParams?.page) || 1;
  const search = invoiceListSearchParams(query, currentPage);
  const [invoice, customers] = await Promise.all([
    fetchInvoiceById(id),
    fetchCustomers(),
  ]);

  if (!invoice) {
    notFound();
  }

  return (
    <main>
      <Breadcrumbs
        breadcrumbs={[
          { label: 'Invoices', href: invoiceListHref(query, currentPage) },
          {
            label: 'Edit Invoice',
            href: `/dashboard/invoices/${id}/edit${search ? `?${search}` : ''}`,
            active: true,
          },
        ]}
      />
      <Form invoice={invoice} customers={customers} query={query} currentPage={currentPage} />
    </main>
  );
}