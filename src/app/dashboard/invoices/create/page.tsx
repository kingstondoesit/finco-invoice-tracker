import Form from '@/app/ui/invoices/create-form';
import Breadcrumbs from '@/app/ui/invoices/breadcrumbs';
import { fetchCustomers } from '@/app/lib/data';
import { invoiceListHref, invoiceListSearchParams } from '@/app/lib/utils';
 
export default async function Page(props: {
  searchParams?: Promise<{ query?: string; page?: string }>;
}) {
  const searchParams = await props.searchParams;
  const query = searchParams?.query ?? '';
  const currentPage = Number(searchParams?.page) || 1;
  const search = invoiceListSearchParams(query, currentPage);
  const customers = await fetchCustomers();
 
  return (
    <main>
      <Breadcrumbs
        breadcrumbs={[
          { label: 'Invoices', href: invoiceListHref(query, currentPage) },
          {
            label: 'Create Invoice',
            href: `/dashboard/invoices/create${search ? `?${search}` : ''}`,
            active: true,
          },
        ]}
      />
      <Form customers={customers} query={query} currentPage={currentPage} />
    </main>
  );
}