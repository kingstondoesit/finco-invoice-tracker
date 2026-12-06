// pg connection test using Next.js environment loading

import { Pool } from 'pg';
import pkg from '@next/env';

const { loadEnvConfig } = pkg;

const projectDir = process.cwd();
loadEnvConfig(projectDir)

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function testConnection() {
  try {
    const res = await pool.query('SELECT * FROM invoices');
    console.log('Connected successfully:', res.rows);
  } catch (error) {
    console.error('Error connecting to database:', error);
  } finally {
    await pool.end();
  }
}

testConnection();