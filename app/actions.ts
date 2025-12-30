'use server'

import { getDb } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import { randomUUID } from 'crypto';

export async function saveEstimate(data: any) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');

  const db = getDb();
  const roomsJson = JSON.stringify(data.rooms);
  
  // Check if client exists or create new
  let clientId = null;
  const existingClientResult = await db.execute({
    sql: 'SELECT id FROM clients WHERE user_id = ? AND name = ?',
    args: [user.id, data.clientInfo.name]
  });
  const existingClient = existingClientResult.rows[0];

  if (existingClient) {
    clientId = existingClient.id as string;
  } else {
    clientId = randomUUID();
    await db.execute({
      sql: `INSERT INTO clients (id, user_id, name, address, phone, property_type)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [clientId, user.id, data.clientInfo.name, data.clientInfo.address, data.clientInfo.phone, data.clientInfo.propertyType]
    });
  }

  const estimateId = randomUUID();
  await db.execute({
    sql: `INSERT INTO estimates (id, user_id, client_id, client_name, client_address, client_phone, property_type, rooms, total_cost, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
        estimateId,
        user.id,
        clientId,
        data.clientInfo.name,
        data.clientInfo.address,
        data.clientInfo.phone,
        data.clientInfo.propertyType,
        roomsJson,
        data.totalCost,
        'draft'
    ]
  });

  revalidatePath('/dashboard/estimates');
  return estimateId;
}

export async function deleteEstimate(id: string) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');
  
  const db = getDb();
  await db.execute({
    sql: 'DELETE FROM estimates WHERE id = ? AND user_id = ?',
    args: [id, user.id]
  });
  
  revalidatePath('/dashboard/estimates');
}

export async function updateEstimateStatus(id: string, status: string) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');

    const db = getDb();
    await db.execute({
      sql: 'UPDATE estimates SET status = ?, updated_at = unixepoch() WHERE id = ? AND user_id = ?',
      args: [status, id, user.id]
    });

    revalidatePath(`/dashboard/estimate/${id}`);
}

export async function updateProfile(data: any) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');
  
  const db = getDb();
  
  const fields: string[] = [];
  const args: any[] = [];
  
  const allowedFields = ['full_name', 'company_name', 'company_address', 'company_phone', 'company_email', 'company_gst'];
  
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      fields.push(`${field} = ?`);
      args.push(data[field]);
    }
  }
  
  if (fields.length === 0) return;
  
  fields.push('updated_at = unixepoch()');
  args.push(user.id); // for the WHERE id = ?
  
  await db.execute({
    sql: `UPDATE profiles SET ${fields.join(', ')} WHERE id = ?`,
    args: args
  });
  
  revalidatePath('/dashboard/settings');
}

export async function updateSettings(data: any) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');
  
  const db = getDb();
  
  const fields: string[] = [];
  const args: any[] = [];
  
  const allowedFields = [
    'app_title', 'primary_color', 'secondary_color',
    'invoice_header_text', 'invoice_footer_text', 'invoice_show_logo', 'invoice_accent_color'
  ];
  
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      fields.push(`${field} = ?`);
      // Convert boolean to number for SQLite if needed, but Turso might handle it.
      // Better be safe.
      let val = data[field];
      if (typeof val === 'boolean') val = val ? 1 : 0;
      args.push(val);
    }
  }
  
  if (fields.length === 0) return;
  
  const existsResult = await db.execute({
    sql: 'SELECT 1 FROM settings WHERE user_id = ?',
    args: [user.id]
  });
  
  if (existsResult.rows.length > 0) {
    fields.push('updated_at = unixepoch()');
    args.push(user.id);
    await db.execute({
      sql: `UPDATE settings SET ${fields.join(', ')} WHERE user_id = ?`,
      args: args
    });
  } else {
    // Should not happen with current seed logic
  }
  
  revalidatePath('/dashboard/settings');
}

export async function createClientAction(data: any) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');

    const db = getDb();
    const clientId = randomUUID();
    await db.execute({
      sql: `INSERT INTO clients (id, user_id, name, address, phone, email, property_type)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [clientId, user.id, data.name, data.address, data.phone, data.email, data.propertyType]
    });

    revalidatePath('/dashboard/clients');
    return clientId;
}

// Service Actions

export async function saveService(data: any) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();

    if (data.id) {
        await db.execute({
          sql: `UPDATE user_services 
                SET name = ?, price_type = ?, base_price = ?, unit = ?, category = ?, updated_at = unixepoch()
                WHERE id = ? AND user_id = ?`,
          args: [data.name, data.price_type, data.base_price, data.unit, data.category, data.id, user.id]
        });
    } else {
        const id = randomUUID();
        await db.execute({
          sql: `INSERT INTO user_services (id, user_id, name, price_type, base_price, unit, category)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
          args: [id, user.id, data.name, data.price_type, data.base_price, data.unit, data.category || 'General']
        });
        
        // Add default options for new service
        const options = [
            { name: "Basic", multiplier: 0.8 },
            { name: "Mid-Range", multiplier: 1.0 },
            { name: "Premium", multiplier: 1.5 }
        ];
        
        const batch = options.map(opt => ({
            sql: 'INSERT INTO service_options (id, service_id, name, multiplier) VALUES (?, ?, ?, ?)',
            args: [randomUUID(), id, opt.name, opt.multiplier]
        }));
        
        await db.batch(batch, "write");
    }

    revalidatePath('/dashboard/settings');
}

export async function deleteService(id: string) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();
    await db.execute({
      sql: 'DELETE FROM user_services WHERE id = ? AND user_id = ?',
      args: [id, user.id]
    });
    revalidatePath('/dashboard/settings');
}

export async function saveServiceOption(data: any) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();
    
    // Verify service belongs to user
    const serviceResult = await db.execute({
      sql: 'SELECT id FROM user_services WHERE id = ? AND user_id = ?',
      args: [data.service_id, user.id]
    });
    if (serviceResult.rows.length === 0) throw new Error('Service not found or unauthorized');

    if (data.id) {
        await db.execute({
          sql: `UPDATE service_options SET name = ?, multiplier = ?, price_override = ?
                WHERE id = ?`,
          args: [data.name, data.multiplier, data.price_override, data.id]
        });
    } else {
        await db.execute({
          sql: `INSERT INTO service_options (id, service_id, name, multiplier, price_override)
                VALUES (?, ?, ?, ?, ?)`,
          args: [randomUUID(), data.service_id, data.name, data.multiplier, data.price_override]
        });
    }
    revalidatePath('/dashboard/settings');
}

export async function deleteServiceOption(id: string) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();
    
    // Check ownership via join
    const optionResult = await db.execute({
      sql: `SELECT so.id FROM service_options so
            JOIN user_services us ON us.id = so.service_id
            WHERE so.id = ? AND us.user_id = ?`,
      args: [id, user.id]
    });

    if (optionResult.rows.length > 0) {
        await db.execute({
          sql: 'DELETE FROM service_options WHERE id = ?',
          args: [id]
        });
    }
    revalidatePath('/dashboard/settings');
}
