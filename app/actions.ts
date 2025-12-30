'use server'

import { getDb } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export async function saveEstimate(data: any) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');

  const db = getDb();
  const roomsJson = JSON.stringify(data.rooms);
  
  // Check if client exists or create new
  let clientId = null;
  const existingClient = db.prepare('SELECT id FROM clients WHERE user_id = ? AND name = ?').get(user.id, data.clientInfo.name) as { id: string } | undefined;

  if (existingClient) {
    clientId = existingClient.id;
  } else {
    clientId = crypto.randomUUID();
    db.prepare(`
      INSERT INTO clients (id, user_id, name, address, phone, property_type)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(clientId, user.id, data.clientInfo.name, data.clientInfo.address, data.clientInfo.phone, data.clientInfo.propertyType);
  }

  const estimateId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO estimates (id, user_id, client_id, client_name, client_address, client_phone, property_type, rooms, total_cost, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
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
  );

  revalidatePath('/dashboard/estimates');
  return estimateId;
}

export async function deleteEstimate(id: string) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');
  
  const db = getDb();
  db.prepare('DELETE FROM estimates WHERE id = ? AND user_id = ?').run(id, user.id);
  
  revalidatePath('/dashboard/estimates');
}

export async function updateEstimateStatus(id: string, status: string) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');

    const db = getDb();
    db.prepare('UPDATE estimates SET status = ?, updated_at = unixepoch() WHERE id = ? AND user_id = ?').run(status, id, user.id);

    revalidatePath(`/dashboard/estimate/${id}`);
}

export async function updateProfile(data: any) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');
  
  const db = getDb();
  
  const fields: string[] = [];
  const values: any[] = [];
  
  const allowedFields = ['full_name', 'company_name', 'company_address', 'company_phone', 'company_email', 'company_gst'];
  
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(data[field]);
    }
  }
  
  if (fields.length === 0) return;
  
  fields.push('updated_at = unixepoch()');
  values.push(user.id);
  
  db.prepare(`
    UPDATE profiles 
    SET ${fields.join(', ')}
    WHERE id = ?
  `).run(...values);
  
  revalidatePath('/dashboard/settings');
}

export async function updateSettings(data: any) {
  const user = await getUser();
  if (!user) throw new Error('Unauthorized');
  
  const db = getDb();
  
  const fields: string[] = [];
  const values: any[] = [];
  
  const allowedFields = [
    'app_title', 'primary_color', 'secondary_color',
    'invoice_header_text', 'invoice_footer_text', 'invoice_show_logo', 'invoice_accent_color'
  ];
  
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(data[field]);
    }
  }
  
  if (fields.length === 0) return;
  
  const exists = db.prepare('SELECT 1 FROM settings WHERE user_id = ?').get(user.id);
  
  if (exists) {
    fields.push('updated_at = unixepoch()');
    values.push(user.id);
    db.prepare(`
      UPDATE settings
      SET ${fields.join(', ')}
      WHERE user_id = ?
    `).run(...values);
  } else {
    // Basic insert if somehow missing (though seed handles this)
    // Simplified for now, assuming settings exist
  }
  
  revalidatePath('/dashboard/settings');
}

export async function createClientAction(data: any) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');

    const db = getDb();
    const clientId = crypto.randomUUID();
    db.prepare(`
        INSERT INTO clients (id, user_id, name, address, phone, email, property_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(clientId, user.id, data.name, data.address, data.phone, data.email, data.propertyType);

    revalidatePath('/dashboard/clients');
    return clientId;
}

// Service Actions

export async function saveService(data: any) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();

    if (data.id) {
        db.prepare(`
            UPDATE user_services 
            SET name = ?, price_type = ?, base_price = ?, unit = ?, category = ?, updated_at = unixepoch()
            WHERE id = ? AND user_id = ?
        `).run(data.name, data.price_type, data.base_price, data.unit, data.category, data.id, user.id);
    } else {
        const id = crypto.randomUUID();
        db.prepare(`
            INSERT INTO user_services (id, user_id, name, price_type, base_price, unit, category)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(id, user.id, data.name, data.price_type, data.base_price, data.unit, data.category || 'General');
        
        // Add default options for new service
        const options = [
            { name: "Basic", multiplier: 0.8 },
            { name: "Mid-Range", multiplier: 1.0 },
            { name: "Premium", multiplier: 1.5 }
        ];
        
        const insertOption = db.prepare('INSERT INTO service_options (id, service_id, name, multiplier) VALUES (?, ?, ?, ?)');
        options.forEach(opt => {
            insertOption.run(crypto.randomUUID(), id, opt.name, opt.multiplier);
        });
    }

    revalidatePath('/dashboard/settings');
}

export async function deleteService(id: string) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();
    db.prepare('DELETE FROM user_services WHERE id = ? AND user_id = ?').run(id, user.id);
    revalidatePath('/dashboard/settings');
}

export async function saveServiceOption(data: any) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();
    
    // Verify service belongs to user
    const service = db.prepare('SELECT id FROM user_services WHERE id = ? AND user_id = ?').get(data.service_id, user.id);
    if (!service) throw new Error('Service not found or unauthorized');

    if (data.id) {
        db.prepare(`
            UPDATE service_options SET name = ?, multiplier = ?, price_override = ?
            WHERE id = ?
        `).run(data.name, data.multiplier, data.price_override, data.id);
    } else {
        db.prepare(`
            INSERT INTO service_options (id, service_id, name, multiplier, price_override)
            VALUES (?, ?, ?, ?, ?)
        `).run(crypto.randomUUID(), data.service_id, data.name, data.multiplier, data.price_override);
    }
    revalidatePath('/dashboard/settings');
}

export async function deleteServiceOption(id: string) {
    const user = await getUser();
    if (!user) throw new Error('Unauthorized');
    const db = getDb();
    
    // Check ownership via join
    const option = db.prepare(`
        SELECT so.id FROM service_options so
        JOIN user_services us ON us.id = so.service_id
        WHERE so.id = ? AND us.user_id = ?
    `).get(id, user.id);

    if (option) {
        db.prepare('DELETE FROM service_options WHERE id = ?').run(id);
    }
    revalidatePath('/dashboard/settings');
}