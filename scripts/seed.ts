/**
 * Seed a fresh Supabase project with enough real-shaped data that every later
 * screen has something to render: a staff user, three clients across all three
 * tiers, a family link, a storm with completed visits and photos, and invoices
 * on both rails.
 *
 *   npm run seed
 *
 * Idempotent: re-running updates the same rows rather than duplicating them.
 * Requires SUPABASE_SERVICE_ROLE_KEY — never run this against production data
 * you care about.
 */
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import type { Database, TablesInsert } from '../src/types/database.types';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const staffEmail = process.env.SEED_STAFF_EMAIL ?? 'tim@propertycompanion.ca';

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Fill in .env.local first.');
  process.exit(1);
}

const db = createClient<Database>(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BUCKET = 'visit-photos';

/** Create (or find) an auth user and force its profile role. */
async function upsertUser(email: string, fullName: string, phone: string, role: 'staff' | 'client' | 'family') {
  // The database only allows the staff role for allowlisted addresses.
  if (role === 'staff') {
    const { error: listError } = await db
      .from('staff_allowlist')
      .upsert({ email: email.trim().toLowerCase(), full_name: fullName }, { onConflict: 'email' });
    if (listError) throw listError;
  }

  const { data: created, error } = await db.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: role === 'staff' ? 'client' : role },
  });

  let userId = created?.user?.id;

  if (error) {
    // Already exists — find them.
    const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
    userId = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
    if (!userId) throw new Error(`Could not create or find user ${email}: ${error.message}`);
  }

  const { data: profile, error: profileError } = await db
    .from('profiles')
    .update({ role, full_name: fullName, phone, email })
    .eq('user_id', userId!)
    .select()
    .single();

  if (profileError) throw profileError;
  console.log(`  ✓ ${role.padEnd(6)} ${email}`);
  return profile;
}

async function upsertProperty(
  ownerId: string,
  address: string,
  area: 'soo' | 'st_joseph',
  type: 'home' | 'cottage',
  routeOrder: number,
  notes: { driveway?: string; lawn?: string; access?: string },
  sizeBand: 'standard' | 'large' | 'estate' = 'standard',
) {
  const { data: existing } = await db.from('properties').select('id').eq('address', address).maybeSingle();

  const payload = {
    owner_id: ownerId,
    address,
    city: area === 'soo' ? 'Sault Ste. Marie' : 'Richards Landing',
    area,
    type,
    size_band: sizeBand,
    route_order: routeOrder,
    driveway_notes: notes.driveway ?? null,
    lawn_notes: notes.lawn ?? null,
    access_notes: notes.access ?? null,
  };

  if (existing) {
    const { data, error } = await db.from('properties').update(payload).eq('id', existing.id).select().single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await db.from('properties').insert(payload).select().single();
  if (error) throw error;
  return data;
}

async function upsertMembership(
  propertyId: string,
  tier: 'seasons' | 'seasons_plus' | 'cottage_watch',
  monthlyPriceCents: number,
  billingMethod: 'card' | 'etransfer',
) {
  const { data: existing } = await db.from('memberships').select('id').eq('property_id', propertyId).maybeSingle();

  const payload = {
    property_id: propertyId,
    tier,
    monthly_price_cents: monthlyPriceCents,
    status: 'active',
    billing_method: billingMethod,
    started_on: '2026-09-01',
    is_founding: true,
  };

  if (existing) {
    const { data, error } = await db.from('memberships').update(payload).eq('id', existing.id).select().single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await db.from('memberships').insert(payload).select().single();
  if (error) throw error;
  return data;
}

/** A small, honest placeholder image so signed-URL rendering has something real. */
async function placeholderJpeg(label: string, width: number, height: number, tint: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="${tint}"/>
    <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle"
      font-family="Helvetica, Arial, sans-serif" font-size="${Math.round(width / 16)}" fill="#ffffff">${label}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}

async function seedPhoto(propertyId: string, visitId: string, name: string, label: string, tint: string, order: number) {
  const path = `${propertyId}/${visitId}/${name}.jpg`;
  const thumbPath = `${propertyId}/${visitId}/${name}_thumb.jpg`;

  const full = await placeholderJpeg(label, 1600, 1200, tint);
  const thumb = await placeholderJpeg(label, 400, 300, tint);

  await db.storage.from(BUCKET).upload(path, full, { contentType: 'image/jpeg', upsert: true });
  await db.storage.from(BUCKET).upload(thumbPath, thumb, { contentType: 'image/jpeg', upsert: true });

  const { data: existing } = await db.from('visit_photos').select('id').eq('storage_path', path).maybeSingle();
  const payload = {
    visit_id: visitId,
    storage_path: path,
    thumb_path: thumbPath,
    caption: label,
    sort_order: order,
    kind: name.startsWith('before') ? 'before' : name.startsWith('after') ? 'after' : 'general',
  };
  if (existing) {
    await db.from('visit_photos').update(payload).eq('id', existing.id);
  } else {
    await db.from('visit_photos').insert(payload);
  }
}

async function main() {
  console.log('Seeding Property Companion…\n');

  console.log('Users');
  const staff = await upsertUser(staffEmail, 'Tim Besserer', '705-555-0100', 'staff');
  const margaret = await upsertUser('margaret.k@example.com', 'Margaret Kowalchuk', '705-555-0141', 'client');
  const doug = await upsertUser('doug.leblanc@example.com', 'Doug LeBlanc', '705-555-0162', 'client');
  const helen = await upsertUser('helen.tremblay@example.com', 'Helen Tremblay', '705-555-0177', 'client');
  const sarah = await upsertUser('sarah.k.toronto@example.com', 'Sarah Kowalchuk', '416-555-0198', 'family');
  if (!staff) throw new Error('staff profile missing');

  console.log('\nProperties');
  const margaretHome = await upsertProperty(margaret.id, '412 Wellington Street East', 'soo', 'home', 1, {
    driveway: 'Double wide, slopes to the road. City plow leaves a heavy ridge — clear it every time.',
    lawn: 'Small front, larger back. Two maples, heavy leaf drop late October.',
    access: 'Side gate latch sticks. Margaret is usually home; knock if the porch light is on.',
  });
  // Long driveway plus a corner lot — the Large band, so his price carries the
  // flat $25 adder on top of the Seasons base.
  const dougHome = await upsertProperty(
    doug.id,
    '87 Korah Road',
    'soo',
    'home',
    2,
    {
      driveway: 'Single, long. Turnaround at the top — plenty of room to stack snow on the west side.',
      lawn: 'Corner lot, boulevard included.',
      access: 'Dog in the yard until 8am. Text before arriving.',
    },
    'large',
  );
  const helenCottage = await upsertProperty(helen.id, '18 Hilton Beach Shore Road', 'st_joseph', 'cottage', 3, {
    driveway: 'Gravel, 60m. Not plowed in winter unless asked — add-on.',
    access: 'Key in the lockbox by the propane tank, code on file. Sump is in the crawlspace, hatch under the stairs.',
  });
  console.log(`  ✓ 3 properties`);

  console.log('\nMemberships');
  const m1 = await upsertMembership(margaretHome.id, 'seasons_plus', 19900, 'card');
  const m2 = await upsertMembership(dougHome.id, 'seasons', 14500 + 2500, 'etransfer');
  const m3 = await upsertMembership(helenCottage.id, 'cottage_watch', 11500, 'etransfer');
  console.log('  ✓ seasons_plus (card), seasons + large band (e-transfer), cottage_watch (e-transfer)');

  console.log('\nFamily link');
  {
    const { data: existing } = await db
      .from('family_links')
      .select('id')
      .eq('property_id', margaretHome.id)
      .eq('invite_email', 'sarah.k.toronto@example.com')
      .maybeSingle();
    const payload = {
      client_id: margaret.id,
      family_id: sarah!.id,
      property_id: margaretHome.id,
      invite_email: 'sarah.k.toronto@example.com',
      invited_name: 'Sarah Kowalchuk',
      status: 'active',
    };
    if (existing) await db.from('family_links').update(payload).eq('id', existing.id);
    else await db.from('family_links').insert(payload);
    console.log('  ✓ Sarah (Toronto) → Margaret’s house, active');
  }

  console.log('\nDispatch event + visits');
  let dispatchId: string;
  {
    const { data: existing } = await db
      .from('dispatch_events')
      .select('id')
      .eq('event_date', '2026-12-14')
      .maybeSingle();
    if (existing) {
      dispatchId = existing.id;
      await db.from('dispatch_events').update({ status: 'done', trigger_note: '9 cm overnight' }).eq('id', existing.id);
    } else {
      const { data, error } = await db
        .from('dispatch_events')
        .insert({ event_date: '2026-12-14', trigger_note: '9 cm overnight', status: 'done' })
        .select()
        .single();
      if (error) throw error;
      dispatchId = data.id;
    }
    console.log('  ✓ 2026-12-14 — 9 cm overnight');
  }

  const visitSpecs = [
    {
      property: margaretHome,
      dispatch: dispatchId,
      visit_type: 'snow',
      scheduled_for: '2026-12-14T12:30:00Z',
      completed_at: '2026-12-14T13:05:00Z',
      client_visible_note: 'Driveway and the plow ridge cleared, front walk and steps shovelled and salted.',
      tech_notes: 'Ridge was heavy and icy. Used the wide blade.',
      photos: [{ name: 'after-1', label: 'Driveway cleared', tint: '#16405f' }],
    },
    {
      property: dougHome,
      dispatch: dispatchId,
      visit_type: 'snow',
      scheduled_for: '2026-12-14T13:15:00Z',
      completed_at: '2026-12-14T13:41:00Z',
      client_visible_note: 'Driveway cleared to the pavement, ridge included. Walk salted.',
      tech_notes: null,
      photos: [{ name: 'after-1', label: 'Driveway cleared', tint: '#0e2c42' }],
    },
    {
      property: margaretHome,
      dispatch: null,
      visit_type: 'eavestrough',
      scheduled_for: '2026-11-02T14:00:00Z',
      completed_at: '2026-11-02T15:20:00Z',
      client_visible_note: 'Eavestroughs cleared front and back, downspouts flushed. Before and after below.',
      tech_notes: 'Back corner was packed solid with maple keys.',
      photos: [
        { name: 'before-1', label: 'Before — packed with leaves', tint: '#66727c' },
        { name: 'after-1', label: 'After — cleared and flushed', tint: '#b0722a' },
      ],
    },
    {
      property: margaretHome,
      dispatch: null,
      visit_type: 'leaf_cleanup',
      scheduled_for: '2026-10-28T14:00:00Z',
      completed_at: '2026-10-28T16:10:00Z',
      client_visible_note: 'Full leaf cleanup, front and back, beds edged and hauled away.',
      tech_notes: null,
      photos: [{ name: 'after-1', label: 'Yard cleared', tint: '#22303c' }],
    },
    {
      property: helenCottage,
      dispatch: null,
      visit_type: 'cottage_check',
      scheduled_for: '2026-12-08T16:00:00Z',
      completed_at: '2026-12-08T16:35:00Z',
      client_visible_note:
        'All clear. Heat holding at 12°C, sump dry, no leaks, doors and windows secure. No storm damage to the roofline.',
      tech_notes: 'Mouse traps in the crawlspace untouched.',
      photos: [
        { name: 'general-1', label: 'Thermostat — 12°C', tint: '#16405f' },
        { name: 'general-2', label: 'Sump — dry', tint: '#66727c' },
      ],
    },
    {
      property: dougHome,
      dispatch: null,
      visit_type: 'snow',
      scheduled_for: '2027-01-06T12:00:00Z',
      completed_at: null,
      client_visible_note: null,
      tech_notes: null,
      photos: [],
    },
  ] as const;

  for (const spec of visitSpecs) {
    const { data: existing } = await db
      .from('visits')
      .select('id')
      .eq('property_id', spec.property.id)
      .eq('visit_type', spec.visit_type)
      .eq('scheduled_for', spec.scheduled_for)
      .maybeSingle();

    const payload = {
      property_id: spec.property.id,
      dispatch_event_id: spec.dispatch,
      visit_type: spec.visit_type,
      status: spec.completed_at ? 'done' : 'scheduled',
      scheduled_for: spec.scheduled_for,
      completed_at: spec.completed_at,
      client_visible_note: spec.client_visible_note,
      tech_notes: spec.tech_notes,
    };

    let visitId: string;
    if (existing) {
      await db.from('visits').update(payload).eq('id', existing.id);
      visitId = existing.id;
    } else {
      const { data, error } = await db.from('visits').insert(payload).select().single();
      if (error) throw error;
      visitId = data.id;
    }

    let order = 0;
    for (const photo of spec.photos) {
      await seedPhoto(spec.property.id, visitId, photo.name, photo.label, photo.tint, order++);
    }
  }
  console.log(`  ✓ ${visitSpecs.length} visits with photos`);

  console.log('\nInvoices');
  const invoiceSpecs = [
    { membership: m1, property: margaretHome, period: 'November 2026', method: 'card', status: 'paid' },
    { membership: m1, property: margaretHome, period: 'December 2026', method: 'card', status: 'sent' },
    { membership: m2, property: dougHome, period: 'November 2026', method: 'etransfer', status: 'paid' },
    { membership: m2, property: dougHome, period: 'December 2026', method: 'etransfer', status: 'sent' },
    { membership: m3, property: helenCottage, period: 'December 2026', method: 'etransfer', status: 'paid' },
  ] as const;

  for (const spec of invoiceSpecs) {
    const amount = spec.membership.monthly_price_cents;
    const tax = Math.round(amount * 0.13);
    const { data: existing } = await db
      .from('invoices')
      .select('id')
      .eq('property_id', spec.property.id)
      .eq('period_label', spec.period)
      .maybeSingle();

    const payload = {
      membership_id: spec.membership.id,
      property_id: spec.property.id,
      period_label: spec.period,
      amount_cents: amount,
      tax_cents: tax,
      total_cents: amount + tax,
      status: spec.status,
      method: spec.method,
      paid_at: spec.status === 'paid' ? new Date('2026-12-03T15:00:00Z').toISOString() : null,
      line_items: [{ description: `${spec.period} membership`, amount_cents: amount }],
    };

    if (existing) await db.from('invoices').update(payload).eq('id', existing.id);
    else await db.from('invoices').insert(payload);
  }
  console.log(`  ✓ ${invoiceSpecs.length} invoices across both rails`);

  console.log('\nLeads');
  const leadSpecs: TablesInsert<'leads'>[] = [
    {
      name: 'Bill Arsenault',
      phone: '705-555-0188',
      email: 'bill.a@example.com',
      address: '221 Cathcart Street, Sault Ste. Marie',
      area: 'soo',
      service_interest: 'seasons_plus',
      heard_from: 'Flyer on the door',
      status: 'new',
    },
    {
      name: 'Janice Fournier',
      phone: '705-555-0134',
      email: null,
      address: '9 Kensington Avenue, Sault Ste. Marie',
      area: 'soo',
      service_interest: 'parents',
      heard_from: 'My daughter found you on Facebook',
      status: 'contacted',
    },
  ];

  for (const lead of leadSpecs) {
    const { data: existing } = await db.from('leads').select('id').eq('address', lead.address ?? '').maybeSingle();
    if (existing) await db.from('leads').update(lead).eq('id', existing.id);
    else await db.from('leads').insert(lead);
  }
  console.log(`  ✓ ${leadSpecs.length} leads`);

  console.log('\nDone. Sign in as any of these with a magic link:');
  console.log(`  staff:  ${staffEmail}`);
  console.log('  client: margaret.k@example.com  (Seasons+, card, has a family link)');
  console.log('  client: doug.leblanc@example.com (Seasons, e-transfer)');
  console.log('  client: helen.tremblay@example.com (Cottage Watch)');
  console.log('  family: sarah.k.toronto@example.com (sees Margaret’s visits only)');
}

main().catch((err) => {
  console.error('\nSeed failed:', err);
  process.exit(1);
});
