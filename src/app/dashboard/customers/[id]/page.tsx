import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchCustomerPurchaseHistory } from '@/app/lib/data';
import { getCustomerPhotoSrc } from '@/app/lib/customer-photo';
import { formatCurrency, formatDateToLocal } from '@/app/lib/utils';
import { lusitana } from '@/app/ui/fonts';

export const metadata = {
  title: 'Customer Purchase History',
};

export default async function CustomerHistoryPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const history = await fetchCustomerPurchaseHistory(id);

  if (!history) notFound();

  const paidTotal = history.purchases
    .filter((purchase) => purchase.status === 'paid')
    .reduce((total, purchase) => total + purchase.amount, 0);
  const pendingTotal = history.purchases
    .filter((purchase) => purchase.status === 'pending')
    .reduce((total, purchase) => total + purchase.amount, 0);

  return (
    <main className="w-full">
      <Link
        href="/dashboard/customers"
        className="text-sm font-medium text-blue-600 hover:underline"
      >
        &larr; Back to customers
      </Link>

      <section className="mt-6 flex flex-col gap-5 rounded-xl bg-gray-50 p-6 sm:flex-row sm:items-center">
        <Image
          src={getCustomerPhotoSrc(history.customer.image_url)}
          alt={`${history.customer.name}'s profile`}
          unoptimized
          width={112}
          height={112}
          className="aspect-square rounded-full object-cover ring-4 ring-white shadow-sm"
        />
        <div>
          <h1 className={`${lusitana.className} text-2xl`}>
            {history.customer.name}
          </h1>
          <p className="mt-1 text-gray-600">{history.customer.email}</p>
          <p className="mt-3 text-sm text-gray-500">
            {history.purchases.length} purchase
            {history.purchases.length === 1 ? '' : 's'} on record
          </p>
        </div>
      </section>

      <section aria-label="Purchase totals" className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-blue-50 p-5">
          <p className="text-sm text-gray-600">Total purchases</p>
          <p className={`${lusitana.className} mt-2 text-2xl`}>
            {history.purchases.length}
          </p>
        </div>
        <div className="rounded-xl bg-green-50 p-5">
          <p className="text-sm text-gray-600">Paid</p>
          <p className={`${lusitana.className} mt-2 text-2xl`}>
            {formatCurrency(paidTotal)}
          </p>
        </div>
        <div className="rounded-xl bg-amber-50 p-5">
          <p className="text-sm text-gray-600">Pending</p>
          <p className={`${lusitana.className} mt-2 text-2xl`}>
            {formatCurrency(pendingTotal)}
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className={`${lusitana.className} mb-4 text-xl`}>
          Purchase activity
        </h2>
        {history.purchases.length === 0 ? (
          <p className="rounded-xl bg-gray-50 p-6 text-gray-500">
            This customer has no purchase activity yet.
          </p>
        ) : (
          <ol className="divide-y divide-gray-200 rounded-xl bg-white px-5">
            {history.purchases.map((purchase) => (
              <li
                key={purchase.id}
                className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    Invoice {purchase.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {formatDateToLocal(purchase.date)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span
                    className={
                      purchase.status === 'paid'
                        ? 'rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800'
                        : 'rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800'
                    }
                  >
                    {purchase.status === 'paid' ? 'Paid' : 'Pending'}
                  </span>
                  <span className={`${lusitana.className} min-w-24 text-right text-lg`}>
                    {formatCurrency(purchase.amount)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
