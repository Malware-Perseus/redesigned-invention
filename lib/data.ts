import { getDb } from '@/lib/db';
import { Estimate, Room, Client, UserService, ServiceOption, Profile, Settings } from '@/lib/types';
import { DEFAULT_PRICING, QUALITY_MULTIPLIERS } from '@/lib/pricing-data';
import { randomUUID } from 'crypto';

// Helper to ensure objects are "plain" for Next.js serialization
function plainify(obj: any) {
  return JSON.parse(JSON.stringify(obj));
}

export async function getEstimates(userId: string): Promise<Estimate[]> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM estimates WHERE user_id = ? ORDER BY created_at DESC',
    args: [userId]
  });
  
  return result.rows.map(e => ({
    ...plainify(e),
    rooms: JSON.parse(e.rooms as string),
    created_at: new Date((e.created_at as number) * 1000).toISOString(),
    updated_at: new Date((e.updated_at as number) * 1000).toISOString()
  })) as unknown as Estimate[];
}

export async function getEstimate(id: string, userId: string): Promise<Estimate | null> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM estimates WHERE id = ? AND user_id = ?',
    args: [id, userId]
  });
  
  const estimate = result.rows[0];
  if (!estimate) return null;
  
  return {
    ...plainify(estimate),
    rooms: JSON.parse(estimate.rooms as string),
    created_at: new Date((estimate.created_at as number) * 1000).toISOString(),
    updated_at: new Date((estimate.updated_at as number) * 1000).toISOString()
  } as unknown as Estimate;
}

export async function getClients(userId: string): Promise<Client[]> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM clients WHERE user_id = ? ORDER BY created_at DESC',
    args: [userId]
  });
  
  return result.rows.map(c => ({
    ...plainify(c),
    created_at: new Date((c.created_at as number) * 1000).toISOString(),
    updated_at: new Date((c.updated_at as number) * 1000).toISOString()
  })) as unknown as Client[];
}

export async function getProfile(userId: string): Promise<Profile | undefined> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM profiles WHERE id = ?',
    args: [userId]
  });
  
  const profile = result.rows[0];
  if (!profile) return undefined;
  
  return {
    ...plainify(profile),
    created_at: new Date((profile.created_at as number) * 1000).toISOString(),
    updated_at: new Date((profile.updated_at as number) * 1000).toISOString()
  } as unknown as Profile;
}

export async function getSettings(userId: string): Promise<Settings | undefined> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM settings WHERE user_id = ?',
    args: [userId]
  });
  
  const settings = result.rows[0];
  if (!settings) return undefined;
  
  return {
    ...plainify(settings),
    invoice_show_logo: !!settings.invoice_show_logo,
    created_at: new Date((settings.created_at as number) * 1000).toISOString(),
    updated_at: new Date((settings.updated_at as number) * 1000).toISOString()
  } as unknown as Settings;
}

export async function getServices(userId: string): Promise<UserService[]> {
  const db = getDb();
  
  const result = await db.execute({
    sql: 'SELECT * FROM user_services WHERE user_id = ?',
    args: [userId]
  });
  
  const existingServices = result.rows;
  
  if (existingServices.length === 0) {
    // Seed logic...
    const oldPricingResult = await db.execute({
      sql: 'SELECT * FROM pricing WHERE user_id = ?',
      args: [userId]
    });
    const pricingMap = new Map(oldPricingResult.rows.map(p => [p.service_name as string, p.price as number]));

    const services: UserService[] = [];
    const batch: any[] = [];

    for (const [name, data] of Object.entries(DEFAULT_PRICING)) {
      const serviceId = randomUUID();
      const price = pricingMap.get(name) || data.price;
      
      batch.push({
        sql: `INSERT INTO user_services (id, user_id, name, price_type, base_price, unit, category)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [serviceId, userId, name, data.type, price, data.unit, 'General']
      });
      
      const options: ServiceOption[] = [];
      for (const [key, val] of Object.entries(QUALITY_MULTIPLIERS)) {
          const optionId = randomUUID();
          batch.push({
            sql: `INSERT INTO service_options (id, service_id, name, multiplier)
                  VALUES (?, ?, ?, ?)`,
            args: [optionId, serviceId, val.label, val.multiplier]
          });
          options.push({ id: optionId, service_id: serviceId, name: val.label, multiplier: val.multiplier });
      }

      services.push({
          id: serviceId,
          user_id: userId,
          name: name,
          price_type: data.type,
          base_price: price,
          unit: data.unit,
          category: 'General',
          options
      });
    }

    if (batch.length > 0) {
        await db.batch(batch, "write");
    }
    
    return plainify(services);
  }
  
  const services = await Promise.all(existingServices.map(async (s) => {
      const optionsResult = await db.execute({
        sql: 'SELECT * FROM service_options WHERE service_id = ?',
        args: [s.id]
      });
      return {
          ...plainify(s),
          options: optionsResult.rows.map(opt => plainify(opt)) as unknown as ServiceOption[]
      };
  }));

  return services as unknown as UserService[];
}