import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const globalForPostgres = globalThis as typeof globalThis & { postgresPool?: Pool };

// Keep a small shared pool per server process for Supabase connections.
export const pool = globalForPostgres.postgresPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  ssl: {
    rejectUnauthorized: false,
  },
});

globalForPostgres.postgresPool = pool;
