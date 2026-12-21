'use server';

import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import { del, put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { pool } from './data';
import type { PoolClient } from 'pg';
import { invoiceListHref } from './utils';

const FormSchema = z.object({
  id: z.string(),
  customer_Id: z.string(),
  amount: z.coerce.number(),
  status: z.enum(['pending', 'paid']),
  date: z.string(),
});

const CreateInvoice = FormSchema.omit({ id: true, date: true });

export async function createInvoice(query: string, page: number, formData: FormData) {
  const client = await pool.connect();
  try {
    const { customer_Id, amount, status } = CreateInvoice.parse({
      customer_Id: formData.get('customerId'),
      amount: formData.get('amount'),
      status: formData.get('status'),
    });
    const amountInCents = Math.round(amount * 100);
    const date = new Date().toISOString().split('T')[0];

    await client.query(
      `INSERT INTO invoices (customer_id, amount, status, date)
     VALUES ($1, $2, $3, $4)`,
      [customer_Id, amountInCents, status, date]
    );

    console.log('Invoice created successfully 🟢');

    await updateRevenue(client);

    revalidatePath('/dashboard/invoices');
    revalidatePath('/dashboard');

  } catch (error) {
    console.error('Error creating invoice:', error);

  } finally {
    client.release();
    redirect(invoiceListHref(query, page));
  }
}

const UpdateInvoice = FormSchema.omit({ id: true, date: true });

export async function updateInvoice(
  id: string,
  query: string,
  page: number,
  formData: FormData,
) {
  const client = await pool.connect();
  try {
    const { customer_Id, amount, status } = UpdateInvoice.parse({
      customer_Id: formData.get('customerId'),
      amount: formData.get('amount'),
      status: formData.get('status'),
    });
    const amountInCents = Math.round(amount * 100);

    await client.query(
      `UPDATE invoices
       SET customer_id = $1, amount = $2, status = $3
       WHERE id = $4`,
      [customer_Id, amountInCents, status, id]
    );

    console.log('Invoice updated successfully 🟢');

    await updateRevenue(client);

    revalidatePath('/dashboard/invoices');
    revalidatePath('/dashboard');

  } catch (error) {
    console.error('Error updating invoice:', error);

  } finally {
    client.release();
    redirect(invoiceListHref(query, page));
  }
}

export async function deleteInvoice(id: string, query: string, page: number) {
  const client = await pool.connect();
  try {
    await client.query(
      `DELETE FROM invoices
       WHERE id = $1`,
      [id]
    );

    console.log('Invoice deleted successfully 🟢');

    await updateRevenue(client);

    revalidatePath('/dashboard/invoices');
    revalidatePath('/dashboard');

  } catch (error) {
    console.error('Error deleting invoice:', error);
  } finally {
    client.release();
  }

  // Return to the same filtered page so it renders the updated records after deletion.
  redirect(invoiceListHref(query, page));
}

// Reuse the invoice action's checked-out connection instead of taking another pool slot.
export async function updateRevenue(client: PoolClient) {
  try {
    // Delete the existing revenue data
    await client.query(`DELETE FROM revenue`);

    // Create a list of all months from Jan to Dec  
    const months = [
      { month: 'Jan' }, { month: 'Feb' }, { month: 'Mar' },
      { month: 'Apr' }, { month: 'May' }, { month: 'Jun' },
      { month: 'Jul' }, { month: 'Aug' }, { month: 'Sep' },
      { month: 'Oct' }, { month: 'Nov' }, { month: 'Dec' }
    ];

    // Calculate revenue for the months that have data  
    const revenueQuery = `  
          SELECT  
              TO_CHAR(date::DATE, 'Mon') AS month,  
              SUM(amount) AS revenue  
          FROM  
              invoices  
          WHERE  
              status = 'paid'  
          GROUP BY  
              TO_CHAR(date::DATE, 'Mon')  
          ORDER BY  
              MIN(date::DATE);  
      `;

    const revenueResult = await client.query(revenueQuery);

    // Create a mapping from month to revenue  
    const revenueMap = revenueResult.rows.reduce((acc, row) => {  
      acc[row.month] = row.revenue;  
      return acc;  
  }, {});  

    // Prepare insert statements for all months and their revenues  
    const insertValues = months.map(m => {
      const revenue = revenueMap[m.month] || null; // Use null if no revenue for the month  
      return `('${m.month}', ${revenue})`;
    }).join(', ');

    // Insert all months with their associated revenue  
    await client.query(`  
          INSERT INTO revenue (month, revenue) VALUES ${insertValues}  
      `);

    console.log("Revenue updated 🟢");
  } catch (error) {
    console.error('Error updating revenue:', error);
  }
}

const customerImageExtensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

const maxCustomerPhotoSize = 3 * 1024 * 1024;

const CreateCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Enter a customer name.').max(255, 'Name must be 255 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.').max(255, 'Email must be 255 characters or fewer.'),
});

export type CreateCustomerState = {
  errors?: {
    name?: string[];
    email?: string[];
    image_file?: string[];
  };
  message?: string;
};

function hasSupportedImageSignature(contentType: string, header: Uint8Array) {
  if (contentType === 'image/jpeg') {
    return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  }

  if (contentType === 'image/png') {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (byte, index) => header[index] === byte,
    );
  }

  if (contentType === 'image/webp') {
    return (
      header[0] === 0x52 &&
      header[1] === 0x49 &&
      header[2] === 0x46 &&
      header[3] === 0x46 &&
      header[8] === 0x57 &&
      header[9] === 0x45 &&
      header[10] === 0x42 &&
      header[11] === 0x50
    );
  }

  return false;
}

export async function createCustomer(
  _previousState: CreateCustomerState,
  formData: FormData,
): Promise<CreateCustomerState> {
  const session = getKindeServerSession();
  if (!(await session.isAuthenticated())) {
    return { message: 'Your session has expired. Sign in and try again.' };
  }

  const user = await session.getUser();
  if (!user?.id) {
    return { message: 'Unable to verify your account. Please sign in again.' };
  }

  const parsed = CreateCustomerSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
  });

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const imageFile = formData.get('image_file');
  if (!(imageFile instanceof File) || imageFile.size === 0) {
    return { errors: { image_file: ['Choose a profile photo to upload.'] } };
  }

  const imageExtension = customerImageExtensions[imageFile.type as keyof typeof customerImageExtensions];
  if (!imageExtension || imageFile.size > maxCustomerPhotoSize) {
    return { errors: { image_file: ['Upload a JPG, PNG, or WebP photo up to 3 MB.'] } };
  }

  const imageHeader = new Uint8Array(await imageFile.slice(0, 12).arrayBuffer());
  if (!hasSupportedImageSignature(imageFile.type, imageHeader)) {
    return { errors: { image_file: ['The selected file is not a valid JPG, PNG, or WebP image.'] } };
  }

  const pathname = `customer-photos/${randomUUID()}.${imageExtension}`;
  let uploadedPath: string | undefined;
  let client: PoolClient | undefined;

  try {
    const uploadedPhoto = await put(pathname, imageFile, {
      access: 'private',
      contentType: imageFile.type,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    uploadedPath = uploadedPhoto.pathname;

    client = await pool.connect();
    await client.query(
      `INSERT INTO customers (name, email, image_url)
       VALUES ($1, $2, $3)`,
      [parsed.data.name, parsed.data.email, uploadedPhoto.pathname],
    );
  } catch (error) {
    if (uploadedPath) {
      try {
        await del(uploadedPath);
      } catch (cleanupError) {
        console.error('Failed to remove an unreferenced customer photo:', cleanupError);
      }
    }
    console.error('Error creating customer:', error);
    return { message: 'Could not save the customer. Please try again.' };
  } finally {
    client?.release();
  }

  revalidatePath('/dashboard/customers');
  revalidatePath('/dashboard');
  redirect('/dashboard/customers');
}
