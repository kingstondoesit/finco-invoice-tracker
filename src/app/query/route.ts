import type { PoolClient } from 'pg';
import { getDatabaseAccess } from '../lib/authorization';
import { pool } from '../lib/db';

async function listInvoices(client: PoolClient) {
    const data = await client.query(`  
        SELECT invoices.amount, invoices.status, customers.name, invoices.amount, customers.email, invoices.id, invoices.date  
        FROM invoices  
        JOIN customers ON invoices.customer_id = customers.id  
    `);  
    return data.rows;  
}  

async function fetchInvoicesPages(client: PoolClient, query: string) {
    const count = await client.query(`  
      SELECT COUNT(*)  
      FROM invoices  
      JOIN customers ON invoices.customer_id = customers.id  
      WHERE customers.name ILIKE $1  
      OR customers.email ILIKE $1  
      OR invoices.amount::text ILIKE $1  
      OR invoices.date::text ILIKE $1  
      OR invoices.status ILIKE $1  
    `, [`%${query}%`]);  // Use an array to safely pass the parameter  

    console.log('results count:', count.rows[0]); 
    return count.rows[0].count;
    }

export async function GET() {
    const access = await getDatabaseAccess();
    if (access === 'anonymous') {
        return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    let client: PoolClient | undefined;
    try {  
        client = await pool.connect();
        const invoices = await listInvoices(client);  
        const count = await fetchInvoicesPages(client, 'delba');

        return Response.json({  
            invoices,  
            "query result": count
        });  
    } catch (error) {  
        console.error(error); // Log the error for further inspection  
        return Response.json(  
            { error: 'Failed to fetch invoices' },  
            { status: 500 }  
        );  
    } finally {  
        client?.release();
    }  
}  