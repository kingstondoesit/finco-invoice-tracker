import { lusitana } from '@/app/ui/fonts';
import Image from 'next/image';
import Link from 'next/link';
import { UserPlusIcon } from '@heroicons/react/24/outline';
import { fetchCustomerProfiles } from '@/app/lib/data';
import { getCustomerPhotoSrc } from '@/app/lib/customer-photo';
import { getDatabaseAccess } from '@/app/lib/authorization';

export const metadata = {
  title: 'Customers',
}

export default async function Page() {
  const [customers, access] = await Promise.all([
    fetchCustomerProfiles(),
    getDatabaseAccess(),
  ]);
  const canWrite = access === 'admin';

  return (
    <main className="w-full">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={`${lusitana.className} text-2xl`}>Customers</h1>
          <p className="mt-2 text-sm text-gray-500">
            Select a customer to review their purchase history.
          </p>
        </div>
        {canWrite && (
          <Link
            href="/dashboard/customers/create"
            className="flex h-10 w-fit items-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <UserPlusIcon className="h-5 w-5" aria-hidden="true" />
            Add customer
          </Link>
        )}
      </div>
      {/*{!canWrite && (
        <p className="mb-6 text-sm text-gray-500">Read-only access. Contact an administrator to make changes.</p>
      )}*/}

      {customers.length === 0 ? (
        <div className="rounded-xl bg-gray-50 p-8 text-center text-gray-500">
          No customers to display yet.
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {customers.map((customer) => (
            <li key={customer.id}>
              <Link
                href={`/dashboard/customers/${customer.id}`}
                aria-label={`View ${customer.name}'s purchase history`}
                className="group flex h-full flex-col items-center rounded-xl bg-gray-50 p-5 text-center transition hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <Image
                  src={getCustomerPhotoSrc(customer.image_url)}
                  alt={`${customer.name}'s profile`}
                  unoptimized
                  width={112}
                  height={112}
                  className="mb-4 aspect-square rounded-full object-cover ring-4 ring-white shadow-sm transition group-hover:ring-blue-100"
                />
                <span className="font-semibold text-gray-900">{customer.name}</span>
                <span className="mt-1 break-all text-sm text-gray-500">
                  {customer.email}
                </span>
                <span className="mt-3 text-sm font-medium text-blue-600">
                  View purchase history
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
