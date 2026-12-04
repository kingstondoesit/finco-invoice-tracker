import { lusitana } from '@/app/ui/fonts';
import Image from 'next/image';
import Link from 'next/link';
import { fetchCustomerProfiles } from '@/app/lib/data';

export const metadata = {
  title: 'Customers',
}

export default async function Page() {
  const customers = await fetchCustomerProfiles();

  return (
    <main className="w-full">
      <div className="mb-8">
        <h1 className={`${lusitana.className} text-2xl`}>Customers</h1>
        <p className="mt-2 text-sm text-gray-500">
          Select a customer to review their purchase history.
        </p>
      </div>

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
                  src={customer.image_url}
                  alt={`${customer.name}'s profile`}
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
