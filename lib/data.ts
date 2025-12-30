import { getDb } from '@/lib/db';
import { Estimate, Room, Client, UserService, ServiceOption, Profile, Settings } from '@/lib/types';
import { DEFAULT_PRICING, QUALITY_MULTIPLIERS } from '@/lib/pricing-data';
import { randomUUID } from 'crypto';

export function getEstimates(userId: string): Estimate[] {
  const db = getDb();
  const estimates = db.prepare('SELECT * FROM estimates WHERE user_id = ? ORDER BY created_at DESC').all(userId) as any[];
  
  return estimates.map(e => ({
    ...e,
    rooms: JSON.parse(e.rooms),
    created_at: new Date(e.created_at * 1000).toISOString(),
    updated_at: new Date(e.updated_at * 1000).toISOString()
  }));
}

export function getEstimate(id: string, userId: string): Estimate | null {
  const db = getDb();
  const estimate = db.prepare('SELECT * FROM estimates WHERE id = ? AND user_id = ?').get(id, userId) as any;
  
  if (!estimate) return null;
  
  return {
    ...estimate,
    rooms: JSON.parse(estimate.rooms),
    created_at: new Date(estimate.created_at * 1000).toISOString(),
    updated_at: new Date(estimate.updated_at * 1000).toISOString()
  };
}

export function getClients(userId: string): Client[] {
  const db = getDb();
  const clients = db.prepare('SELECT * FROM clients WHERE user_id = ? ORDER BY created_at DESC').all(userId) as any[];
  
  return clients.map(c => ({
    ...c,
    created_at: new Date(c.created_at * 1000).toISOString(),
    updated_at: new Date(c.updated_at * 1000).toISOString()
  }));
}

export function getProfile(userId: string): Profile | undefined {
  const db = getDb();
  const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(userId) as any;
  
  if (!profile) return undefined;
  
  return {
    ...profile,
    created_at: new Date(profile.created_at * 1000).toISOString(),
    updated_at: new Date(profile.updated_at * 1000).toISOString()
  };
}

export function getSettings(userId: string): Settings | undefined {
  const db = getDb();
  const settings = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(userId) as any;
  
  if (!settings) return undefined;
  
  return {
    ...settings,
    invoice_show_logo: !!settings.invoice_show_logo,
    created_at: new Date(settings.created_at * 1000).toISOString(),
    updated_at: new Date(settings.updated_at * 1000).toISOString()
  };
}

export function getServices(userId: string): UserService[] {
  const db = getDb();
  
  const existingServices = db.prepare('SELECT * FROM user_services WHERE user_id = ?').all(userId) as any[];
  
  if (existingServices.length === 0) {
    const insertService = db.prepare(`
      INSERT INTO user_services (id, user_id, name, price_type, base_price, unit, category)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const insertOption = db.prepare(`
      INSERT INTO service_options (id, service_id, name, multiplier)
      VALUES (?, ?, ?, ?)
    `);

    // Check for old custom pricing overrides
    const oldPricing = db.prepare('SELECT * FROM pricing WHERE user_id = ?').all(userId) as any[];
    const pricingMap = new Map(oldPricing.map(p => [p.service_name, p.price]));

    const services: UserService[] = [];

    const transaction = db.transaction(() => {
      for (const [name, data] of Object.entries(DEFAULT_PRICING)) {
        const serviceId = randomUUID();
        // Use override price if exists, else default
        const price = pricingMap.get(name) || data.price;
        
        insertService.run(serviceId, userId, name, data.type, price, data.unit, 'General');
        
        const options: ServiceOption[] = [];
        for (const [key, val] of Object.entries(QUALITY_MULTIPLIERS)) {
            const optionId = randomUUID();
            insertOption.run(optionId, serviceId, val.label, val.multiplier);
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
    });

    transaction();
    return services;
  }
  
  const services = existingServices.map(s => ({
      ...s,
      options: db.prepare('SELECT * FROM service_options WHERE service_id = ?').all(s.id) as ServiceOption[]
  }));

  return services;
}