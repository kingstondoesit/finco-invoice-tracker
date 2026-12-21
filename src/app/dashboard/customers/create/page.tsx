import Link from 'next/link';
import { lusitana } from '@/app/ui/fonts';
import CreateCustomerForm from '@/app/ui/customers/create-form';

export const metadata = {
  title: 'Create Customer',
};

export default function CreateCustomerPage() {
  return (
    <main className="w-full">
      <Link
        href="/dashboard/customers"
        className="text-sm font-medium text-blue-600 hover:underline"
      >
        &larr; Back to customers
      </Link>

      <div className="mb-8 mt-6">
        <h1 className={`${lusitana.className} text-2xl`}>Create customer profile</h1>
        <p className="mt-2 text-sm text-gray-500">
          Add a customer using the same details shown on existing profiles.
        </p>
      </div>

      <CreateCustomerForm />
    </main>
  );
}
