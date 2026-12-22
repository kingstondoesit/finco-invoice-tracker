import bcrypt from 'bcryptjs';
import type { PoolClient } from 'pg';
import { getDatabaseAccess } from '../lib/authorization';
import { invoices, customers, revenue, users } from '../lib/placeholder-data';
import { pool } from '../lib/db';

export const runtime = 'nodejs';

// Create the users table and insert any placeholder users that are not already present.
async function seedUsers(client: PoolClient) {
  await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL
    )
  `);

  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    await client.query(
      `INSERT INTO users (id, name, email, password)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [user.id, user.name, user.email, hashedPassword],
    );
  }
}

// Create the invoices table and add placeholder invoices without duplicating existing rows.
async function seedInvoices(client: PoolClient) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS invoices (
      id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
      customer_id UUID NOT NULL,
      amount INT NOT NULL,
      status VARCHAR(255) NOT NULL,
      date DATE NOT NULL,
      UNIQUE (customer_id, amount, status, date)
    )
  `);

  let insertedCount = 0;
  for (const invoice of invoices) {
    const existingInvoice = await client.query(
      `SELECT 1 FROM invoices
       WHERE customer_id = $1 AND amount = $2 AND status = $3 AND date = $4`,
      [invoice.customer_id, invoice.amount, invoice.status, invoice.date],
    );

    if (existingInvoice.rowCount === 0) {
      await client.query(
        `INSERT INTO invoices (customer_id, amount, status, date)
         VALUES ($1, $2, $3, $4)`,
        [invoice.customer_id, invoice.amount, invoice.status, invoice.date],
      );
      insertedCount += 1;
    }
  }

  console.log(`Inserted ${insertedCount} new invoices`);
}

// Create the customers table and insert any placeholder customers that are not already present.
async function seedCustomers(client: PoolClient) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      image_url VARCHAR(255) NOT NULL
    )
  `);

  for (const customer of customers) {
    await client.query(
      `INSERT INTO customers (id, name, email, image_url)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [customer.id, customer.name, customer.email, customer.image_url],
    );
  }
}

// Create the revenue table and insert any placeholder revenue rows that are not already present.
async function seedRevenue(client: PoolClient) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS revenue (
      month VARCHAR(4) NOT NULL UNIQUE,
      revenue INT NOT NULL
    )
  `);

  for (const rev of revenue) {
    await client.query(
      `INSERT INTO revenue (month, revenue)
       VALUES ($1, $2)
       ON CONFLICT (month) DO NOTHING`,
      [rev.month, rev.revenue],
    );
  }
}

export async function POST() {
  const access = await getDatabaseAccess();
  if (access === 'anonymous') {
    return Response.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (access !== 'admin') {
    return Response.json({ error: 'Administrator access required' }, { status: 403 });
  }

  let client: PoolClient | undefined;
  let transactionStarted = false;

  try {
    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;
    await seedUsers(client);
    await seedCustomers(client);
    await seedInvoices(client);
    await seedRevenue(client);
    await client.query('COMMIT');
    transactionStarted = false;

    return Response.json({ message: 'Database seeded successfully' });
  } catch (error) {
    console.error('Database seeding failed:', error);
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Database seed rollback failed:', rollbackError);
      }
    }
    return Response.json({ error: 'Failed to seed database' }, { status: 500 });
  } finally {
    client?.release();
  }
}
